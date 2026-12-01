import { normalizeHostname } from './hostname';

export interface IdentifiedRule {
  id: string;
  hostnamePattern: string;
}

/**
 * Finds the rule that already owns a hostname pattern (compared after normalization). Pass the id
 * of the rule being edited so it does not collide with itself.
 *
 * @example findRuleWithPattern(rules, 'WWW.Facebook.com', editedRule.id)
 */
export function findRuleWithPattern<Rule extends IdentifiedRule>(
  rules: readonly Rule[],
  rawPattern: string,
  ignoredRuleId?: string,
): Rule | undefined {
  const normalizedPattern = normalizeHostname(rawPattern);
  return rules.find(
    (rule) => rule.id !== ignoredRuleId && rule.hostnamePattern === normalizedPattern,
  );
}
