import { browser } from 'wxt/browser';

export interface ActivatedTab {
  tabId: number;
  windowId: number;
}

/**
 * Subscribes to tab activation. Browser APIs are only touched in src/platform so the core and the
 * UI stay portable.
 *
 * @example onTabActivated(({ tabId }) => console.log(tabId))
 */
export function onTabActivated(listener: (activatedTab: ActivatedTab) => void): void {
  browser.tabs.onActivated.addListener(({ tabId, windowId }) => listener({ tabId, windowId }));
}
