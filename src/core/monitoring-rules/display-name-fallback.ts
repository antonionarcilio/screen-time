import { normalizeHostname } from './hostname';

/**
 * The display name of a rule: what the user typed, or the domain when the field was left empty
 * (the form promises "if empty, we use the domain"). Stays empty without a hostname so the draft
 * check can still report the missing name.
 *
 * @example displayNameOrHostname('', 'WWW.Facebook.com') // 'facebook.com'
 */
export function displayNameOrHostname(displayName: string, hostname: string): string {
  if (displayName.trim() !== '') return displayName;
  return normalizeHostname(hostname);
}
