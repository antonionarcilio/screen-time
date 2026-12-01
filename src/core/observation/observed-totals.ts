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
