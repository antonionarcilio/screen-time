import { normalizeHostname } from './hostname';

export interface HostnameRule {
  hostnamePattern: string;
  enabled: boolean;
}

/**
 * A pattern matches the exact hostname and any of its subdomains. The label boundary (the dot)
 * is what keeps `notfacebook.com` from matching `facebook.com`.
 *
 * @example hostnameMatchesPattern('m.facebook.com', 'facebook.com') // true
 * @example hostnameMatchesPattern('notfacebook.com', 'facebook.com') // false
 */
export function hostnameMatchesPattern(hostname: string, normalizedPattern: string): boolean {
  const normalizedHostname = normalizeHostname(hostname);
  return (
    normalizedHostname === normalizedPattern || normalizedHostname.endsWith(`.${normalizedPattern}`)
  );
}

/**
 * Returns the enabled rule that decides whether a hostname is recorded; disabled rules never
 * match. When several enabled rules cover the hostname (`facebook.com` and `m.facebook.com`), the
 * most specific (longest) pattern wins so the result does not depend on list order.
 *
 * @example findMatchingRule(rules, 'www.facebook.com')?.displayName
 */
export function findMatchingRule<Rule extends HostnameRule>(
  rules: readonly Rule[],
  hostname: string,
): Rule | undefined {
  return rules
    .filter((rule) => rule.enabled && hostnameMatchesPattern(hostname, rule.hostnamePattern))
    .reduce<Rule | undefined>(
      (best, rule) =>
        best === undefined || rule.hostnamePattern.length > best.hostnamePattern.length
          ? rule
          : best,
      undefined,
    );
}
