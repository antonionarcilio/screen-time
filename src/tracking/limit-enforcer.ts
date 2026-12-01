import type {
  ObservedTab,
  TrackingEvent,
  TrackingPolicy,
} from '@/core/session-tracking/session-tracking';
import { resolveMonitoredHostname } from '@/core/session-tracking/session-tracking';
import { clearAlarm, scheduleOneShotAlarm } from '@/platform/alarms';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { TrackingState } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from '@/storage/database';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { redirectToBlockPage } from './block-tab';
import { readLimitDecision } from './limit-decision-reader';

export const LIMIT_ALARM_NAME = 'screenTimeLimitExhaustion';

export interface LimitEnforcer {
  /**
   * Looks at the tab an event is about before time is counted for it. If its site is blocked the
   * tab is redirected and the returned event describes it as unmonitored, so no interval opens.
   */
  screenEvent(
    state: TrackingState,
    event: TrackingEvent,
    at: number,
    rules: readonly MonitoringRule[],
    policy: TrackingPolicy,
  ): Promise<TrackingEvent>;
  /** One-shot alarm for the moment the focused site's allowance runs out; cleared when none applies. */
  syncAlarm(state: TrackingState, at: number, rules: readonly MonitoringRule[]): Promise<void>;
}

// Idle and window-state events are about the system or the window, not about a tab to screen.
function tabOfEvent(event: TrackingEvent): ObservedTab | null {
  return 'tab' in event ? event.tab : null;
}

function withUnmonitoredTab(event: TrackingEvent, tab: ObservedTab): TrackingEvent {
  if (!('tab' in event)) return event;
  return { ...event, tab: { ...tab, hostname: null } };
}

/**
 * Re-submits the focused tab as a navigation, so the same screening that guards every event also
 * runs when an alarm fires, the heartbeat beats or the limits change. Null when nothing that
 * counts has focus (nothing to enforce).
 */
export async function buildEnforcementEvent(): Promise<TrackingEvent | null> {
  const { focusedTab } = await loadTrackingState();
  if (focusedTab === null || focusedTab.monitoredHostname === null) return null;
  const { windowId, tabId, monitoredHostname } = focusedTab;
  return {
    type: 'tab-navigated',
    tab: { windowId, tabId, hostname: monitoredHostname, incognito: false },
  };
}

async function screenEventAgainstLimits(
  database: ScreenTimeDatabase,
  state: TrackingState,
  event: TrackingEvent,
  at: number,
  context: { rules: readonly MonitoringRule[]; policy: TrackingPolicy },
): Promise<TrackingEvent> {
  const tab = tabOfEvent(event);
  const hostname = tab && resolveMonitoredHostname(tab, context.rules, context.policy);
  if (!tab || !hostname) return event;
  const { rules } = context;
  const openInterval = state.openInterval;
  const decision = await readLimitDecision({ database, hostname, rules, openInterval, now: at });
  if (decision.action === 'allow') return event;
  await redirectToBlockPage(tab.tabId, hostname, decision.limitId);
  return withUnmonitoredTab(event, tab);
}

async function syncLimitAlarm(
  database: ScreenTimeDatabase,
  state: TrackingState,
  at: number,
  rules: readonly MonitoringRule[],
): Promise<void> {
  const hostname = state.openInterval && state.focusedTab?.monitoredHostname;
  if (!hostname) return clearAlarm(LIMIT_ALARM_NAME);
  const decision = await readLimitDecision({
    database,
    hostname,
    rules,
    openInterval: state.openInterval,
    now: at,
  });
  // Already exhausted while counting (a race with the screening): fire as soon as the browser allows.
  const when = decision.action === 'block' ? at : decision.exhaustsAt;
  if (when === null) return clearAlarm(LIMIT_ALARM_NAME);
  await scheduleOneShotAlarm(LIMIT_ALARM_NAME, when);
}

/**
 * Enforcement of site limits for the tracker. Blocking uses the pure decision of src/core/limits;
 * this module only gathers its inputs and acts on it (redirect, alarm).
 *
 * Alarm granularity is coarse (about 30 seconds), so a site can be blocked slightly after its
 * allowance ran out; the one-minute heartbeat bounds the worst case. This is a known limit.
 *
 * @example const enforcer = createLimitEnforcer(database)
 */
export function createLimitEnforcer(database: ScreenTimeDatabase): LimitEnforcer {
  return {
    screenEvent: (state, event, at, rules, policy) =>
      screenEventAgainstLimits(database, state, event, at, { rules, policy }),
    syncAlarm: (state, at, rules) => syncLimitAlarm(database, state, at, rules),
  };
}
