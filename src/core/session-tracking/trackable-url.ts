import { normalizeHostname } from '@/core/monitoring-rules/hostname';

const TRACKABLE_PROTOCOLS = new Set(['http:', 'https:']);
const TRAILING_DOT = /\.$/;

/**
 * The only thing the product keeps from a tab URL: its normalized hostname, and only for http and
 * https pages. Browser internal pages, extension pages, local files and blank pages return null so
 * they can never be recorded. The URL itself is discarded here.
 *
 * @example hostnameFromTrackableUrl('https://www.Facebook.com/home?x=1') // 'facebook.com'
 * @example hostnameFromTrackableUrl('chrome://extensions') // null
 */
export function hostnameFromTrackableUrl(url: string | undefined): string | null {
  if (url === undefined || !URL.canParse(url)) return null;
  const parsed = new URL(url);
  if (!TRACKABLE_PROTOCOLS.has(parsed.protocol)) return null;
  const hostname = normalizeHostname(parsed.hostname).replace(TRAILING_DOT, '');
  return hostname === '' ? null : hostname;
}
