import { hostnameMatchesPattern } from './matching';

interface PatternRule {
  hostnamePattern: string;
}

/**
 * Whether a recorded hostname belongs to `rule` alone: the pattern covers it and no other rule
 * has a longer (more specific) pattern that covers it too. Used to delete a site's history without
 * touching the history of a subdomain that has its own rule.
 *
 * @example isHostnameOwnedByRule('m.facebook.com', { hostnamePattern: 'facebook.com' }, []) // true
 */
export function isHostnameOwnedByRule(
  hostname: string,
  rule: PatternRule,
  otherRules: readonly PatternRule[],
): boolean {
  if (!hostnameMatchesPattern(hostname, rule.hostnamePattern)) return false;
  return !otherRules.some(
    (other) =>
      other.hostnamePattern.length > rule.hostnamePattern.length &&
      hostnameMatchesPattern(hostname, other.hostnamePattern),
  );
}
