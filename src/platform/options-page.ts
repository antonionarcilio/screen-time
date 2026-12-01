import { browser } from 'wxt/browser';

/**
 * Opens the full options page (it opens in a tab; see the options entrypoint).
 *
 * @example await openOptionsPage()
 */
export async function openOptionsPage(): Promise<void> {
  await browser.runtime.openOptionsPage();
}
