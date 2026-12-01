import { normalizeHostname } from '../monitoring-rules/hostname';
import { KNOWN_SITE_NAMES } from './known-site-names';

// Mirrors the display-name limit in the monitoring-rule schema (1-80 after trim).
export const MAXIMUM_DISPLAY_NAME_LENGTH = 80;
// Second-level labels that only qualify a country suffix (example.com.br, bbc.co.uk).
const QUALIFYING_LABELS = new Set(['com', 'co', 'org', 'net', 'gov', 'edu', 'ac', 'or', 'ne']);

function lookupKnownSite(normalizedHostname: string): string | undefined {
  const labels = normalizedHostname.split('.');
  for (let start = 0; start < labels.length - 1; start += 1) {
    const known = KNOWN_SITE_NAMES[labels.slice(start).join('.')];
    if (known) return known;
  }
  return undefined;
}

// Drops the top-level suffix, and a qualifying label before it, always keeping one label.
function stripSuffix(labels: string[]): string[] {
  if (labels.length < 2) return labels;
  const withoutTopLevel = labels.slice(0, -1);
  const last = withoutTopLevel[withoutTopLevel.length - 1] ?? '';
  const isQualifier = withoutTopLevel.length >= 2 && QUALIFYING_LABELS.has(last);
  return isQualifier ? withoutTopLevel.slice(0, -1) : withoutTopLevel;
}

function capitalizeWords(label: string): string {
  return label
    .split('-')
    .filter((word) => word !== '')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// The main label is the one left of the suffix, which also discards `m.`, `mobile.` and any other
// subdomain, so m.example.com and www.example.com name the same site as example.com.
function deriveGenericName(normalizedHostname: string): string {
  const labels = normalizedHostname.split('.').filter((label) => label !== '');
  const remaining = stripSuffix(labels);
  return capitalizeWords(remaining[remaining.length - 1] ?? '');
}

/**
 * Whether the dictionary names this hostname (directly or through a parent domain). Shares the
 * suffix-walk lookup with suggestDisplayName so "known" never drifts from what gets suggested.
 *
 * @example isKnownSite('m.youtube.com') // true
 * @example isKnownSite('example.org') // false
 */
export function isKnownSite(hostname: string): boolean {
  return lookupKnownSite(normalizeHostname(hostname)) !== undefined;
}

/**
 * Suggested display name for a hostname: the bundled dictionary first, then the capitalised main
 * label. Pure and local (no browser API, no network) so the options form and the popup share it.
 * Returns '' only when the input has no usable label (for example an empty field); a valid
 * hostname always yields a name that passes the 1-80 character display-name validation.
 *
 * @example suggestDisplayName('m.youtube.com') // 'YouTube'
 * @example suggestDisplayName('www.some-shop.com.br') // 'Some Shop'
 */
export function suggestDisplayName(hostname: string): string {
  const normalizedHostname = normalizeHostname(hostname);
  const suggestion = lookupKnownSite(normalizedHostname) ?? deriveGenericName(normalizedHostname);
  return suggestion.slice(0, MAXIMUM_DISPLAY_NAME_LENGTH).trim();
}
