import { findRuleWithPattern } from '@/core/monitoring-rules/rule-list';
import {
  displayNameSchema,
  hostnamePatternSchema,
  monitoringRuleDraftSchema,
  type MonitoringRule,
  type MonitoringRuleDraft,
} from './monitoring-rule';

export interface DraftProblems {
  hostnamePattern?: 'invalid' | 'duplicate';
  displayName?: 'invalid';
}

export type DraftCheck =
  { success: true; draft: MonitoringRuleDraft } | { success: false; problems: DraftProblems };

function findHostnameProblem(
  rawPattern: string,
  rules: readonly MonitoringRule[],
  ignoredRuleId: string | undefined,
): DraftProblems['hostnamePattern'] {
  const parsed = hostnamePatternSchema.safeParse(rawPattern);
  if (!parsed.success) return 'invalid';
  return findRuleWithPattern(rules, parsed.data, ignoredRuleId) ? 'duplicate' : undefined;
}

/**
 * Checks what the user typed against the schema and the existing list, and says which field is
 * wrong and why. The UI maps these codes to localized messages; the repository still enforces the
 * same rules by throwing, so a stale form can never corrupt the stored list.
 *
 * @example checkMonitoringRuleDraft({ hostnamePattern: 'x', displayName: 'X', enabled: true }, [])
 */
export function checkMonitoringRuleDraft(
  input: { hostnamePattern: string; displayName: string; enabled: boolean; categoryId?: string },
  rules: readonly MonitoringRule[],
  ignoredRuleId?: string,
): DraftCheck {
  const problems: DraftProblems = {};
  const hostnameProblem = findHostnameProblem(input.hostnamePattern, rules, ignoredRuleId);
  if (hostnameProblem) problems.hostnamePattern = hostnameProblem;
  if (!displayNameSchema.safeParse(input.displayName).success) problems.displayName = 'invalid';
  if (Object.keys(problems).length > 0) return { success: false, problems };
  return { success: true, draft: monitoringRuleDraftSchema.parse(input) };
}
