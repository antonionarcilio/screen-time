import { browser, type Browser } from 'wxt/browser';

export interface ActivatedTab {
  tabId: number;
  windowId: number;
}

/** A tab reduced to what tracking needs. The URL is read here and turned into a hostname upstream. */
export interface BrowserTab {
  tabId: number;
  windowId: number;
  url: string | undefined;
  incognito: boolean;
}

type Listener<Payload> = (payload: Payload) => void | Promise<void>;

function toBrowserTab(tab: Browser.tabs.Tab | undefined): BrowserTab | null {
  if (tab?.id === undefined) return null;
  return { tabId: tab.id, windowId: tab.windowId, url: tab.url, incognito: tab.incognito };
}

/**
 * Subscribes to tab activation. Browser APIs are only touched in src/platform so the core and the
 * UI stay portable. Returns the unsubscribe function.
 *
 * @example const stop = onTabActivated(({ tabId }) => console.log(tabId))
 */
export function onTabActivated(listener: Listener<ActivatedTab>): () => void {
  const onActivated = ({ tabId, windowId }: ActivatedTab) => listener({ tabId, windowId });
  browser.tabs.onActivated.addListener(onActivated);
  return () => browser.tabs.onActivated.removeListener(onActivated);
}

/**
 * Subscribes to tabs that loaded another address (only updates that carry a new URL). Returns the
 * unsubscribe function.
 *
 * @example const stop = onTabNavigated((tab) => console.log(tab.url))
 */
export function onTabNavigated(listener: Listener<BrowserTab>): () => void {
  const onUpdated = (_tabId: number, changes: { url?: string }, tab: Browser.tabs.Tab) => {
    const browserTab = toBrowserTab(tab);
    if (changes.url !== undefined && browserTab) return listener(browserTab);
  };
  browser.tabs.onUpdated.addListener(onUpdated);
  return () => browser.tabs.onUpdated.removeListener(onUpdated);
}

/** Reads one tab; null when it no longer exists (closed between the event and the read). */
export async function readTab(tabId: number): Promise<BrowserTab | null> {
  try {
    return toBrowserTab(await browser.tabs.get(tabId));
  } catch {
    return null;
  }
}

/** Reads the active tab of one window; null when the window has none or is gone. */
export async function readActiveTab(windowId: number): Promise<BrowserTab | null> {
  const [activeTab] = await browser.tabs.query({ active: true, windowId });
  return toBrowserTab(activeTab);
}

/**
 * Sends a tab to another address using the tabs permission the extension already has. A tab that
 * was closed meanwhile is ignored. Resolves true when the tab was redirected.
 *
 * @example await redirectTab(tabId, blockPageAddress)
 */
export async function redirectTab(tabId: number, url: string): Promise<boolean> {
  try {
    await browser.tabs.update(tabId, { url });
    return true;
  } catch {
    return false;
  }
}
