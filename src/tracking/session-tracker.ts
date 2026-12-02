import { trackSession, type TrackingEvent } from '@/core/session-tracking/session-tracking';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { addInterval } from '@/storage/interval-repository';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { listExcludedHostnames } from '@/storage/exclusion-list-repository';
import { loadSettings } from '@/storage/settings-repository';
import { loadTrackingState, saveTrackingState } from '@/storage/tracking-state-repository';
import { recordObservedSpan } from './observed-recording';
import { buildTrackingPolicy } from './tracking-policy';
import { buildEnforcementEvent, createLimitEnforcer } from './limit-enforcer';
import { createOrphanControls } from './orphan-controls';
import { createSerialQueue } from './serial-queue';

export interface SessionTrackerDependencies {
  database: ScreenTimeDatabase;
  /** The wall clock, injected so tests control time. The core never reads it. */
  now: () => number;
  /** Time zone for observed buckets (default: the machine's); tests inject one. */
  readTimeZone?: () => string;
}

export interface SessionTracker {
  /**
   * Queues one browser event. `at` is taken when the event arrives, before any asynchronous read,
   * so time spent waiting in the queue is never added to or removed from an interval.
   */
  track(buildEvent: () => Promise<TrackingEvent | null>): Promise<void>;
  /**
   * Closes the interval in progress at its last heartbeat if the worker was gone for too long.
   * Resolves true when it did, so the caller can re-read the focus and reopen counting.
   */
  recoverOrphan(): Promise<boolean>;
  /** Stamps the interval in progress as alive now (no-op when none is in progress). */
  stampHeartbeat(): Promise<void>;
  /**
   * Re-checks the focused tab against its limits (alarm, heartbeat, changed limits): redirects it
   * and closes its interval when its site is exhausted, and re-schedules the exhaustion alarm.
   */
  enforce(): Promise<void>;
  /** Forgets the cached rules; the next event reads them again from storage. */
  forgetRules(): void;
  /** Forgets the cached exclusion list; the next event reads it again from storage. */
  forgetExclusions(): void;
  /** Forgets the cached settings; the next event reads them again from storage. */
  forgetSettings(): void;
}

// Rules, exclusions and settings are read on every event, so they are cached until storage reports a change.
function createStoredValueCache<Value>(read: () => Promise<Value>) {
  let cached: Promise<Value> | null = null;
  return {
    load: () => (cached ??= read()),
    forget: () => {
      cached = null;
    },
  };
}

function createConfigurationCaches() {
  const rules = createStoredValueCache<MonitoringRule[]>(listMonitoringRules);
  const settings = createStoredValueCache(loadSettings);
  const exclusions = createStoredValueCache(listExcludedHostnames);
  const forgetters = {
    forgetRules: rules.forget,
    forgetSettings: settings.forget,
    forgetExclusions: exclusions.forget,
  };
  return { rules, settings, exclusions, forgetters };
}

function createEventApplier(dependencies: SessionTrackerDependencies) {
  const { rules, settings, exclusions, forgetters } = createConfigurationCaches();
  const enforcer = createLimitEnforcer(dependencies.database);
  async function applyEvent(event: TrackingEvent, at: number): Promise<void> {
    const state = await loadTrackingState();
    const policy = buildTrackingPolicy(await settings.load(), await exclusions.load());
    const currentRules = await rules.load();
    // An exhausted site is redirected before trackSession runs, so no interval opens for it.
    const screened = await enforcer.screenEvent(state, event, at, currentRules, policy);
    const result = trackSession(state, screened, at, currentRules, policy);
    if (result.interval) await addInterval(dependencies.database, result.interval);
    await recordObservedSpan(dependencies, result.observedSpan);
    if (result.state !== state) await saveTrackingState(result.state);
    await enforcer.syncAlarm(result.state, at, currentRules);
  }
  return { applyEvent, ...forgetters };
}

/**
 * Connects the pure counting rule to storage: loads state, rules and settings, applies one event,
 * persists the closed interval and then the new state. If the worker dies between the two writes,
 * the interval is kept and the state is re-synced by the next focus event, which is preferred over
 * counting time twice.
 *
 * @example const tracker = createSessionTracker({ database, now: Date.now })
 */
export function createSessionTracker(dependencies: SessionTrackerDependencies): SessionTracker {
  const enqueue = createSerialQueue();
  const { applyEvent, ...forgetters } = createEventApplier(dependencies);

  const enqueueEvent = (buildEvent: () => Promise<TrackingEvent | null>, at: number) =>
    enqueue(async () => {
      const event = await buildEvent();
      if (event) await applyEvent(event, at);
    });

  return {
    ...createOrphanControls(dependencies, enqueue),
    track: (buildEvent) => enqueueEvent(buildEvent, dependencies.now()),
    enforce: () => enqueueEvent(buildEnforcementEvent, dependencies.now()),
    ...forgetters,
  };
}
