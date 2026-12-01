import type { ReportedInterval } from './range-report';

/**
 * The interval still in progress as a closed span ending now, so reports that include today
 * count it live (user story 31). Returns null when it has no positive length yet.
 *
 * @example closeOpenIntervalAt({ hostname: 'facebook.com', startedAt: 1_000 }, 61_000)
 */
export function closeOpenIntervalAt(
  openInterval: { hostname: string; startedAt: number } | null,
  nowMilliseconds: number,
): ReportedInterval | null {
  if (openInterval === null || nowMilliseconds <= openInterval.startedAt) return null;
  return { ...openInterval, endedAt: nowMilliseconds };
}
