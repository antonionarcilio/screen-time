import { hostnameMatchesPattern, findMatchingRule } from '@/core/monitoring-rules/matching';
import type { HostnameRule } from '@/core/monitoring-rules/matching';
import type { MonitoringMode } from '@/schemas/settings';
import { isAutomaticallySkippedHostname } from './automatic-skips';

/**
 * How a hostname is treated: `monitored` (an enabled rule covers it: full intervals), `observed`
 * (outside the list while the mode is "all": only totals per local day and hour) or `ignored`
 * (nothing about it is stored).
 */
export type TrackingTier = 'monitored' | 'observed' | 'ignored';

export interface TrackingTierInput {
  /** Normalized hostname, as `hostnameFromTrackableUrl` returns it. */
  hostname: string;
  monitoringMode: MonitoringMode;
  rules: readonly HostnameRule[];
  /** Normalized patterns that are never recorded; each one covers its subdomains. */
  excludedHostnames: readonly string[];
}

/**
 * True when an excluded pattern covers the hostname (the pattern itself or any subdomain).
 *
 * @example isHostnameExcluded('m.bank.com', ['bank.com']) // true
 */
export function isHostnameExcluded(
  hostname: string,
  excludedHostnames: readonly string[],
): boolean {
  return excludedHostnames.some((pattern) => hostnameMatchesPattern(hostname, pattern));
}

/**
 * The single decision "what does the product keep for this hostname". Order matters: automatic
 * skips and the exclusion list come first so they are ignored completely (not even observed); an
 * enabled rule comes before the mode so a monitored hostname is never observed (never counted
 * twice); only then does the mode decide about unlisted hostnames. Pure: nothing is read.
 *
 * @example classifyHostname({ hostname: 'reddit.com', monitoringMode: 'all', rules: [], excludedHostnames: [] }) // 'observed'
 */
export function classifyHostname(input: TrackingTierInput): TrackingTier {
  const { hostname, monitoringMode, rules, excludedHostnames } = input;
  if (isAutomaticallySkippedHostname(hostname)) return 'ignored';
  if (isHostnameExcluded(hostname, excludedHostnames)) return 'ignored';
  if (findMatchingRule(rules, hostname)) return 'monitored';
  return monitoringMode === 'all' ? 'observed' : 'ignored';
}
