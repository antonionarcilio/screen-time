import type { Interval } from '@/schemas/interval';

/** Visits shorter than this are fast tab switching, not attention: they are never stored. */
export const MINIMUM_INTERVAL_MS = 1_000;

/**
 * Consecutive intervals of one hostname separated by at most this much become one. WHY 5 s: long
 * enough to absorb a reload, a quick look at another window or an idle blip, short enough that a
 * real break (which reports should show as two visits) is never glued together.
 */
export const MERGE_GAP_MS = 5_000;

/** True for an interval too short to store. */
export function isTooShortToStore(interval: Interval): boolean {
  return interval.endedAt - interval.startedAt < MINIMUM_INTERVAL_MS;
}

/**
 * True when `next` continues `previous`: same hostname and the gap between them is within
 * `MERGE_GAP_MS`. Overlap counts as a zero gap. The caller must also be sure no other hostname was
 * recorded in between, which needs storage.
 *
 * @example isContinuation({ hostname: 'a.com', startedAt: 0, endedAt: 9_000 }, { hostname: 'a.com', startedAt: 12_000, endedAt: 20_000 }) // true
 */
export function isContinuation(previous: Interval, next: Interval): boolean {
  return previous.hostname === next.hostname && next.startedAt - previous.endedAt <= MERGE_GAP_MS;
}
