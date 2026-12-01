import { buildBlockPageQuery } from '@/core/limits/block-page-address';
import { hostnameFromTrackableUrl } from '@/core/session-tracking/trackable-url';
import { limitBlockedPageAddress } from '@/platform/extension-pages';
import { readTab, redirectTab } from '@/platform/tabs';

/**
 * Replaces a tab on a blocked site with the block page, which carries the limit id and the
 * original address in its own address (the address is never stored by the extension). The tab is
 * re-read first: if it already moved to another site, it is left alone rather than redirected for
 * a page it is no longer on.
 *
 * @example await redirectToBlockPage(tabId, 'facebook.com', limit.id)
 */
export async function redirectToBlockPage(
  tabId: number,
  blockedHostname: string,
  limitId: string,
): Promise<void> {
  const tab = await readTab(tabId);
  if (tab?.url === undefined || hostnameFromTrackableUrl(tab.url) !== blockedHostname) return;
  await redirectTab(tabId, limitBlockedPageAddress() + buildBlockPageQuery(limitId, tab.url));
}
