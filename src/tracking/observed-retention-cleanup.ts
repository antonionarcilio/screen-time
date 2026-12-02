import { oldestRetainedDay } from '@/core/observation/observed-retention';
import { ensurePeriodicAlarm, onAlarmFired } from '@/platform/alarms';
import { readLocalTimeZone } from '@/platform/time-zone';
import { deleteObservedBucketsBefore } from '@/storage/observed-bucket-repository';
import { loadSettings } from '@/storage/settings-repository';
import type { SessionTrackerDependencies } from './session-tracker';

export const OBSERVED_CLEANUP_ALARM_NAME = 'screenTimeObservedCleanup';
// A few times a day is plenty for a retention measured in days, and keeps the worker asleep
// otherwise. It is deliberately not the tracking heartbeat: that one runs every minute.
export const OBSERVED_CLEANUP_PERIOD_MINUTES = 6 * 60;

/**
 * Deletes the observed buckets older than the stored retention. It runs whether or not the mode
 * is on: turning the mode off keeps the data "until the retention period expires", so the cleanup
 * must keep expiring it. Returns how many buckets were deleted.
 *
 * @example await cleanUpExpiredObservedData({ database, now: Date.now })
 */
export async function cleanUpExpiredObservedData(
  dependencies: SessionTrackerDependencies,
): Promise<number> {
  const { observedRetentionDays } = await loadSettings();
  const timeZone = (dependencies.readTimeZone ?? readLocalTimeZone)();
  const cutoffDay = oldestRetainedDay(dependencies.now(), timeZone, observedRetentionDays);
  return deleteObservedBucketsBefore(dependencies.database, cutoffDay);
}

function runCleanupReportingFailure(dependencies: SessionTrackerDependencies): Promise<void> {
  return cleanUpExpiredObservedData(dependencies).then(
    () => undefined,
    (error: unknown) => console.error('Observed data cleanup failed', error),
  );
}

/**
 * Cleans up when the worker starts and every time the cleanup alarm fires, with no page open. The
 * alarm listener is added synchronously (so the browser can wake the worker for it); the alarm is
 * created in the background only when missing. Returns the unsubscribe function.
 *
 * @example const stop = registerObservedRetentionCleanup({ database, now: Date.now })
 */
export function registerObservedRetentionCleanup(
  dependencies: SessionTrackerDependencies,
): () => void {
  const stopListening = onAlarmFired(OBSERVED_CLEANUP_ALARM_NAME, () =>
    runCleanupReportingFailure(dependencies),
  );
  void ensurePeriodicAlarm(OBSERVED_CLEANUP_ALARM_NAME, OBSERVED_CLEANUP_PERIOD_MINUTES);
  void runCleanupReportingFailure(dependencies);
  return stopListening;
}
