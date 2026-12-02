import { hostnameMatchesPattern } from './matching';

/**
 * The rules an exclusion would silence: those whose pattern is the excluded hostname or one of
 * its subdomains. Enabled and paused rules both count, because resuming a paused rule must not
 * quietly do nothing. A rule that is a PARENT of the excluded hostname keeps working for the rest
 * of its subdomains, so it is not a conflict.
 *
 * @example findRulesCoveredByExclusion(rules, 'facebook.com') // rules for facebook.com and m.facebook.com
 */
export function findRulesCoveredByExclusion<Rule extends { hostnamePattern: string }>(
  rules: readonly Rule[],
  normalizedExcludedHostname: string,
): Rule[] {
  return rules.filter((rule) =>
    hostnameMatchesPattern(rule.hostnamePattern, normalizedExcludedHostname),
  );
}
