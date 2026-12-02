import { recoverOrphanedInterval, stampHeartbeat } from '@/core/session-tracking/orphan-recovery';
import { addInterval } from '@/storage/interval-repository';
import { recordObservedSpan, type ObservedRecordingDependencies } from './observed-recording';
import { loadTrackingState, saveTrackingState } from '@/storage/tracking-state-repository';

/**
 * Closes the interval (or observed session) in progress at its last sign of life when the worker was gone too long.
 * The interval is stored before the state is cleared: a death in between keeps the interval and
 * the next recovery sees it already stale again, which is preferred over losing it.
 * Returns whether it recovered one.
 */
export async function recoverOrphanAt(
  dependencies: ObservedRecordingDependencies,
  at: number,
): Promise<boolean> {
  const state = await loadTrackingState();
  const result = recoverOrphanedInterval(state, at);
  if (result.state === state) return false;
  if (result.interval) await addInterval(dependencies.database, result.interval);
  await recordObservedSpan(dependencies, result.observedSpan);
  await saveTrackingState(result.state);
  return true;
}

/** Stamps the interval in progress as alive at `at`; writes nothing when none is in progress. */
export async function stampHeartbeatAt(at: number): Promise<void> {
  const state = await loadTrackingState();
  const stamped = stampHeartbeat(state, at);
  if (stamped !== state) await saveTrackingState(stamped);
}
