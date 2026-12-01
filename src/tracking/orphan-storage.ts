import { recoverOrphanedInterval, stampHeartbeat } from '@/core/session-tracking/orphan-recovery';
import type { ScreenTimeDatabase } from '@/storage/database';
import { addInterval } from '@/storage/interval-repository';
import { loadTrackingState, saveTrackingState } from '@/storage/tracking-state-repository';

/**
 * Closes the interval in progress at its last sign of life when the worker was gone too long.
 * The interval is stored before the state is cleared: a death in between keeps the interval and
 * the next recovery sees it already stale again, which is preferred over losing it.
 * Returns whether it recovered one.
 */
export async function recoverOrphanAt(database: ScreenTimeDatabase, at: number): Promise<boolean> {
  const state = await loadTrackingState();
  const result = recoverOrphanedInterval(state, at);
  if (result.state === state) return false;
  if (result.interval) await addInterval(database, result.interval);
  await saveTrackingState(result.state);
  return true;
}

/** Stamps the interval in progress as alive at `at`; writes nothing when none is in progress. */
export async function stampHeartbeatAt(at: number): Promise<void> {
  const state = await loadTrackingState();
  const stamped = stampHeartbeat(state, at);
  if (stamped !== state) await saveTrackingState(stamped);
}
