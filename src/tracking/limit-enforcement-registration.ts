import { onAlarmFired } from '@/platform/alarms';
import { onLimitOverridesChanged } from '@/storage/limit-override-repository';
import { onLimitsChanged } from '@/storage/limit-repository';
import { HEARTBEAT_ALARM_NAME } from './heartbeat-tracking';
import { LIMIT_ALARM_NAME } from './limit-enforcer';
import type { SessionTracker } from './session-tracker';

/**
 * Re-checks the focused tab against its limits when the exhaustion alarm fires, on every
 * heartbeat (the backstop for a late or missed alarm) and when the limits change (edited, paused,
 * removed) or their overrides do (more minutes, ignore for today). Listeners are added synchronously so the browser can wake the worker for the alarm.
 * Returns the unsubscribe functions.
 *
 * @example const stops = registerLimitEnforcement(tracker)
 */
export function registerLimitEnforcement(tracker: SessionTracker): Array<() => void> {
  const enforce = () => tracker.enforce();
  return [
    onAlarmFired(LIMIT_ALARM_NAME, enforce),
    onAlarmFired(HEARTBEAT_ALARM_NAME, enforce),
    onLimitsChanged(enforce),
    onLimitOverridesChanged(enforce),
  ];
}
