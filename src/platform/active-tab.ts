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

/**
 * The title of the tab the user is looking at in the current window, or undefined when there is
 * none. Read only at the moment a rule is named; callers must not keep it beyond that rule's
 * display name. Uses the existing tabs permission and makes no network request.
 *
 * @example const title = await readCurrentTabTitle()
 */
export async function readCurrentTabTitle(): Promise<string | undefined> {
  const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
  return activeTab?.title;
}
