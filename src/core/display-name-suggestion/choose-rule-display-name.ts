import { normalizeHostname } from '../monitoring-rules/hostname';
import {
  isKnownSite,
  MAXIMUM_DISPLAY_NAME_LENGTH,
  suggestDisplayName,
} from './suggest-display-name';

const URL_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
// A single token that looks like an address: host with a dot and a letters-only suffix, optional port and path.
const BARE_ADDRESS = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i;
const WWW_PREFIX = /^www\./;

function looksLikeUrl(title: string, hostname: string): boolean {
  if (URL_SCHEME.test(title)) return true;
  if (normalizeHostname(title).replace(WWW_PREFIX, '') === hostname) return true;
  return BARE_ADDRESS.test(title);
}

function usableTabTitle(tabTitle: string | undefined, hostname: string): string | undefined {
  const title = tabTitle?.trim() ?? '';
  if (title === '' || title.length > MAXIMUM_DISPLAY_NAME_LENGTH) return undefined;
  return looksLikeUrl(title, hostname) ? undefined : title;
}

/**
 * Display name for the rule the popup creates: the dictionary name for a known site, else the
 * tab title when it is short and clean, else the generic name derived from the hostname. Pure: the
 * title is only an input here and is never kept. A valid hostname always yields a valid name.
 *
 * @example chooseRuleDisplayName('youtube.com', '(3) Home') // 'YouTube'
 * @example chooseRuleDisplayName('some-shop.com', 'Some Shop - Deals') // 'Some Shop - Deals'
 * @example chooseRuleDisplayName('some-shop.com', 'https://some-shop.com/') // 'Some Shop'
 */
export function chooseRuleDisplayName(hostname: string, tabTitle: string | undefined): string {
  if (isKnownSite(hostname)) return suggestDisplayName(hostname);
  return usableTabTitle(tabTitle, normalizeHostname(hostname)) ?? suggestDisplayName(hostname);
}
