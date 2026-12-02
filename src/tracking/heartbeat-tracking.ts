import { HEARTBEAT_PERIOD_MS } from '@/core/session-tracking/orphan-recovery';
import { ensurePeriodicAlarm, onAlarmFired } from '@/platform/alarms';
import type { SessionTracker } from './session-tracker';

export const HEARTBEAT_ALARM_NAME = 'screenTimeHeartbeat';

export interface HeartbeatTracking {
  stop(): void;
}

/**
 * Recovers an orphaned interval and, if one was closed, re-reads the focus so counting resumes at
 * the current time when the user is still on a monitored site. Returns whether it recovered.
 */
async function recoverOrphanAndResume(
  tracker: SessionTracker,
  refreshFocus: () => Promise<void>,
): Promise<boolean> {
  const recovered = await tracker.recoverOrphan();
  if (recovered) await refreshFocus();
  return recovered;
}

/**
 * Keeps the interval in progress crash-safe: a one-minute alarm stamps it as alive, and a worker
 * that starts (or an alarm that fires) after a long silence closes it at its last stamp instead of
 * the current time, so a crash loses at most about one minute. A heartbeat that arrives after a
 * long silence is itself the first sign the worker was gone, so it recovers before stamping.
 * The alarm listener is added synchronously; the alarm is created in the background only if missing.
 *
 * @example const heartbeat = registerHeartbeatTracking(tracker, refreshFocus)
 */
export function registerHeartbeatTracking(
  tracker: SessionTracker,
  refreshFocus: () => Promise<void>,
): HeartbeatTracking {
  const stopListening = onAlarmFired(HEARTBEAT_ALARM_NAME, async () => {
    if (!(await recoverOrphanAndResume(tracker, refreshFocus))) await tracker.stampHeartbeat();
    // Backstop for a focus or full-screen change whose event never reached the worker: Chrome on
    // Linux can report "no window" when focus moves between windows and then nothing for the window
    // that got it. Re-reading who has focus costs a no-op when nothing changed.
    await refreshFocus();
  });
  void ensurePeriodicAlarm(HEARTBEAT_ALARM_NAME, HEARTBEAT_PERIOD_MS / 60_000);
  void recoverOrphanAndResume(tracker, refreshFocus);
  return { stop: stopListening };
}
