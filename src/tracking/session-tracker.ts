import { trackSession, type TrackingEvent } from '@/core/session-tracking/session-tracking';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { addInterval } from '@/storage/interval-repository';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { loadTrackingState, saveTrackingState } from '@/storage/tracking-state-repository';
import { createOrphanControls } from './orphan-controls';
import { createSerialQueue } from './serial-queue';

export interface SessionTrackerDependencies {
  database: ScreenTimeDatabase;
  /** The wall clock, injected so tests control time. The core never reads it. */
  now: () => number;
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
  /** Forgets the cached rules; the next event reads them again from storage. */
  forgetRules(): void;
}

// Rules are read on every event, so they are cached until storage reports a change.
function createRulesCache() {
  let cached: Promise<MonitoringRule[]> | null = null;
  return {
    load: () => (cached ??= listMonitoringRules()),
    forget: () => {
      cached = null;
    },
  };
}

/**
 * Connects the pure counting rule to storage: loads state and rules, applies one event, persists
 * the closed interval and then the new state. If the worker dies between the two writes, the
 * interval is kept and the state is re-synced by the next focus event, which is preferred over
 * counting time twice.
 *
 * @example const tracker = createSessionTracker({ database, now: Date.now })
 */
export function createSessionTracker(dependencies: SessionTrackerDependencies): SessionTracker {
  const enqueue = createSerialQueue();
  const rules = createRulesCache();

  async function applyEvent(event: TrackingEvent, at: number): Promise<void> {
    const state = await loadTrackingState();
    const result = trackSession(state, event, at, await rules.load());
    if (result.interval) await addInterval(dependencies.database, result.interval);
    if (result.state !== state) await saveTrackingState(result.state);
  }

  const enqueueEvent = (buildEvent: () => Promise<TrackingEvent | null>, at: number) =>
    enqueue(async () => {
      const event = await buildEvent();
      if (event) await applyEvent(event, at);
    });

  return {
    ...createOrphanControls(dependencies, enqueue),
    track: (buildEvent) => enqueueEvent(buildEvent, dependencies.now()),
    forgetRules: rules.forget,
  };
}
