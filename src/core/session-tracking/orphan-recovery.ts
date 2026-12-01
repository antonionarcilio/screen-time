import type { TrackingState } from '@/schemas/tracking-state';
import type { TrackingResult } from './session-tracking';

/** How often the alarm stamps the interval in progress: the most time a crash can lose. */
export const HEARTBEAT_PERIOD_MS = 60_000;

/**
 * How old the last sign of life may be before the interval in progress counts as orphaned.
 * WHY 2.5 periods: the alarm can fire late and a worker wake-up can take a moment, so one missed
 * beat must not be mistaken for a crash (that would cut a live interval and lose time); two full
 * periods plus half a period of slack means the worker really was gone. A worker that merely
 * stopped and resumed (the browser stops idle workers after about 30 s) is always younger than
 * this, so its interval is kept untouched: nothing lost, nothing counted twice.
 */
export const ORPHAN_THRESHOLD_MS = 2.5 * HEARTBEAT_PERIOD_MS;

/** The last time the interval in progress is known to have been alive: its heartbeat, or its start. */
function lastSignOfLife(openInterval: NonNullable<TrackingState['openInterval']>): number {
  return openInterval.lastHeartbeatAt ?? openInterval.startedAt;
}

/**
 * Records that the interval in progress is still alive at `at`. Returns the same state object when
 * nothing is in progress, so callers can skip the storage write.
 *
 * @example const alive = stampHeartbeat(state, 60_000)
 */
export function stampHeartbeat(state: TrackingState, at: number): TrackingState {
  if (!state.openInterval) return state;
  return { ...state, openInterval: { ...state.openInterval, lastHeartbeatAt: at } };
}

/**
 * If the interval in progress has shown no sign of life for longer than the threshold, the worker
 * was gone (crash, system sleep, frozen browser): close it at its last sign of life instead of `at`,
 * because nothing proves the user kept looking at the site after that. Otherwise returns the same
 * state with no interval. Pure: time is passed in. After a recovery the caller re-reads the focus,
 * which opens a fresh interval at `at` if the user is still on a monitored site.
 *
 * @example
 * // heartbeat at 60 s, worker back at 600 s -> interval closed at 60 s
 * recoverOrphanedInterval(state, 600_000).interval // { hostname, startedAt: 0, endedAt: 60_000 }
 */
export function recoverOrphanedInterval(state: TrackingState, at: number): TrackingResult {
  const open = state.openInterval;
  if (!open || at - lastSignOfLife(open) <= ORPHAN_THRESHOLD_MS) return { state, interval: null };
  const endedAt = lastSignOfLife(open);
  const interval =
    endedAt > open.startedAt
      ? { hostname: open.hostname, startedAt: open.startedAt, endedAt }
      : null;
  return { state: { ...state, openInterval: null }, interval };
}
