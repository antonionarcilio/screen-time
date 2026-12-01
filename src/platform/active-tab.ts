import { browser } from 'wxt/browser';

/**
 * The address of the tab the user is looking at in the current window, or undefined when there is
 * none. Callers must reduce it to a hostname right away: the URL itself is never stored.
 *
 * @example const url = await readCurrentTabUrl()
 */
export async function readCurrentTabUrl(): Promise<string | undefined> {
  const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
  return activeTab?.url;
}
