const LEADING_WWW = /^www\./;
const HOSTNAME_LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const MAXIMUM_HOSTNAME_LENGTH = 253;

/**
 * Canonical form of a hostname: trimmed, lowercase, without a leading `www.`. It is the only unit
 * the product records, and it is applied to both rule patterns and observed hostnames so the two
 * always compare equal. No public suffix list is used.
 *
 * @example normalizeHostname('WWW.Facebook.com') // 'facebook.com'
 */
export function normalizeHostname(rawHostname: string): string {
  return rawHostname.trim().toLowerCase().replace(LEADING_WWW, '');
}

/**
 * True when an already normalized hostname is a plausible DNS name with at least two labels. The
 * two-label floor keeps a rule like `com` from silently matching a whole top-level domain.
 *
 * @example isValidHostname('m.facebook.com') // true
 * @example isValidHostname('https://facebook.com/') // false
 */
export function isValidHostname(normalizedHostname: string): boolean {
  if (normalizedHostname.length > MAXIMUM_HOSTNAME_LENGTH) return false;
  const labels = normalizedHostname.split('.');
  return labels.length >= 2 && labels.every((label) => HOSTNAME_LABEL.test(label));
}
