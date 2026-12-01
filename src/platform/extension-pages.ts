import { browser } from 'wxt/browser';

/**
 * The address of the unlisted page shown instead of a site whose daily limit is used up. It is a
 * page of the extension (not http), so tracking never records it.
 *
 * @example const base = limitBlockedPageAddress() // "chrome-extension://<id>/limit-blocked.html"
 */
export function limitBlockedPageAddress(): string {
  return browser.runtime.getURL('/limit-blocked.html' as never);
}
