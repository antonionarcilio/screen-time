export interface ObservedHostnameTotal {
  hostname: string;
  milliseconds: number;
}

/**
 * Sums buckets per hostname, largest first (ties by hostname so the order is stable). This is the
 * only view of observed time the product shows: totals, never a timeline.
 *
 * @example totalObservedByHostname([{ hostname: 'a.com', milliseconds: 5 }, { hostname: 'a.com', milliseconds: 7 }]) // [{ hostname: 'a.com', milliseconds: 12 }]
 */
export function totalObservedByHostname(
  buckets: readonly ObservedHostnameTotal[],
): ObservedHostnameTotal[] {
  const totals = new Map<string, number>();
  for (const { hostname, milliseconds } of buckets) {
    totals.set(hostname, (totals.get(hostname) ?? 0) + milliseconds);
  }
  return [...totals]
    .map(([hostname, milliseconds]) => ({ hostname, milliseconds }))
    .sort((a, b) => b.milliseconds - a.milliseconds || a.hostname.localeCompare(b.hostname));
}

/**
 * Sum of every hostname's observed time: the single "time outside your list" figure. It is a
 * separate number on purpose and is never added to a monitored total.
 *
 * @example sumObservedMilliseconds([{ hostname: 'a.com', milliseconds: 5 }, { hostname: 'b.com', milliseconds: 7 }]) // 12
 */
export function sumObservedMilliseconds(totals: readonly ObservedHostnameTotal[]): number {
  return totals.reduce((sum, total) => sum + total.milliseconds, 0);
}
