import { onAlarmFired } from '@/platform/alarms';
import { onLimitsChanged } from '@/storage/limit-repository';
import { HEARTBEAT_ALARM_NAME } from './heartbeat-tracking';
import { LIMIT_ALARM_NAME } from './limit-enforcer';
import { registerLimitWarning } from './limit-warning-badge';
import type { SessionTracker, SessionTrackerDependencies } from './session-tracker';

/**
 * Re-checks the focused tab against its limits when the exhaustion alarm fires, on every
 * heartbeat (the backstop for a late or missed alarm) and when the limits change (edited, paused,
 * removed). Listeners are added synchronously so the browser can wake the worker for the alarm.
 * Also registers the warning at 80% on the icon badge.
 * Returns the unsubscribe functions.
 *
 * @example const stops = registerLimitEnforcement(tracker, dependencies)
 */
export function registerLimitEnforcement(
  tracker: SessionTracker,
  dependencies: SessionTrackerDependencies,
): Array<() => void> {
  const enforce = () => tracker.enforce();
  return [
    onAlarmFired(LIMIT_ALARM_NAME, enforce),
    onAlarmFired(HEARTBEAT_ALARM_NAME, enforce),
    onLimitsChanged(enforce),
    ...registerLimitWarning(tracker, dependencies),
  ];
}
