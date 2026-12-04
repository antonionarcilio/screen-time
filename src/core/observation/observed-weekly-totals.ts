import type { ObservedBucket } from '@/schemas/observed-bucket';
import type { ObservedDayRange } from './observed-period';

/**
 * Per hostname, the observed time inside each window (same order as `windows`). Days outside every
 * window are ignored, and a hostname with no time in any window is left out. Totals only: the hour
 * of a bucket is never looked at.
 *
 * @example weeklyTotalsByHostname(buckets, windows).get('a.com') // [12, 4]
 */
export function weeklyTotalsByHostname(
  buckets: readonly ObservedBucket[],
  windows: readonly ObservedDayRange[],
): Map<string, number[]> {
  const totals = new Map<string, number[]>();
  for (const bucket of buckets) {
    const index = windows.findIndex(
      ({ firstDay, lastDay }) => bucket.day >= firstDay && bucket.day <= lastDay,
    );
    if (index === -1) continue;
    const series = totals.get(bucket.hostname) ?? windows.map(() => 0);
    series[index] = (series[index] ?? 0) + bucket.milliseconds;
    totals.set(bucket.hostname, series);
  }
  return totals;
}
