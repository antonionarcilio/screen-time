import { hostnameMatchesPattern } from './matching';

/**
 * The rule that already covers a hostname, enabled or paused. Unlike `findMatchingRule` this
 * ignores `enabled`: a paused rule still owns the site, so creating a second rule for it would
 * only produce a duplicate the user has to untangle. The most specific (longest) pattern wins.
 *
 * @example findCoveringRule(rules, 'm.reddit.com')?.enabled // false when only a paused reddit.com rule exists
 */
export function findCoveringRule<Rule extends { hostnamePattern: string }>(
  rules: readonly Rule[],
  hostname: string,
): Rule | undefined {
  return rules
    .filter((rule) => hostnameMatchesPattern(hostname, rule.hostnamePattern))
    .sort((first, second) => second.hostnamePattern.length - first.hostnamePattern.length)[0];
}
