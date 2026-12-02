import { loadTrackingState } from './tracking-state-repository';
import type { ScreenTimeDatabase } from './database';
import { deleteAllObservedBuckets } from './observed-bucket-repository';
import { updateSettings } from './settings-repository';

/** What to do with the observed data when the monitoring mode is turned off. */
export type ObservedDataChoice = 'keep' | 'delete';

const SESSION_CLOSE_POLL_MILLISECONDS = 50;
const SESSION_CLOSE_MAXIMUM_WAIT_MILLISECONDS = 3_000;

// Turning the mode off makes the worker close the observed session in progress, which writes its
// last bucket. Deleting before that would leave this last span behind, so wait (bounded) until the
// worker has closed it. The wait is a fallback to a plain delete, never a failure.
async function waitForObservedSessionToClose(): Promise<void> {
  const deadline = Date.now() + SESSION_CLOSE_MAXIMUM_WAIT_MILLISECONDS;
  while (Date.now() < deadline) {
    if ((await loadTrackingState()).openObservedSession === null) return;
    await new Promise((resolve) => setTimeout(resolve, SESSION_CLOSE_POLL_MILLISECONDS));
  }
}

/**
 * Turns the monitoring mode off (recording stops) and applies the answer to "what about the
 * observed data": 'keep' leaves it for the retention cleanup to expire, 'delete' clears it now.
 * Monitored intervals, rules, categories and limits are never touched.
 *
 * @example await turnMonitoringModeOff(database, 'delete')
 */
export async function turnMonitoringModeOff(
  database: ScreenTimeDatabase,
  choice: ObservedDataChoice,
): Promise<void> {
  await updateSettings({ monitoringMode: 'allowlist' });
  if (choice === 'keep') return;
  await waitForObservedSessionToClose();
  await deleteAllObservedBuckets(database);
}
