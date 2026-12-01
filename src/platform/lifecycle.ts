import { browser } from 'wxt/browser';

/**
 * Calls `listener` when the browser starts or the extension is installed or updated: the two
 * moments when session storage is empty but a window may already be open and focused.
 * Returns the unsubscribe function.
 *
 * @example const stop = onBrowserSessionStart(() => console.log('fresh session'))
 */
export function onBrowserSessionStart(listener: () => void | Promise<void>): () => void {
  const onStartup = () => listener();
  const onInstalled = () => listener();
  browser.runtime.onStartup.addListener(onStartup);
  browser.runtime.onInstalled.addListener(onInstalled);
  return () => {
    browser.runtime.onStartup.removeListener(onStartup);
    browser.runtime.onInstalled.removeListener(onInstalled);
  };
}
