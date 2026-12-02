import { findRulesCoveredByExclusion } from '@/core/monitoring-rules/exclusion-conflicts';
import type { MonitoringRule } from './monitoring-rule';
import { excludedHostnameSchema } from './excluded-hostnames';

export type ExcludedHostnameCheck =
  | { success: true; hostname: string }
  | { success: false; problem: 'invalid' | 'duplicate' }
  | { success: false; problem: 'conflict'; conflictingPatterns: string[] };

/**
 * Checks what the user typed against the schema, the current list and the monitored rules, and
 * says why it is refused. The UI maps the codes to localized messages; the repository enforces
 * the same rules by throwing, so a stale form can never corrupt the stored list.
 *
 * @example checkExcludedHostname('Bank.example.com', [], rules)
 */
export function checkExcludedHostname(
  rawHostname: string,
  excludedHostnames: readonly string[],
  rules: readonly MonitoringRule[],
): ExcludedHostnameCheck {
  const parsed = excludedHostnameSchema.safeParse(rawHostname);
  if (!parsed.success) return { success: false, problem: 'invalid' };
  const hostname = parsed.data;
  if (excludedHostnames.includes(hostname)) return { success: false, problem: 'duplicate' };
  const covered = findRulesCoveredByExclusion(rules, hostname);
  if (covered.length > 0) {
    const conflictingPatterns = covered.map((rule) => rule.hostnamePattern);
    return { success: false, problem: 'conflict', conflictingPatterns };
  }
  return { success: true, hostname };
}
