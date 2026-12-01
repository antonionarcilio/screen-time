import { browser } from 'wxt/browser';

// Firefox on Manifest V2 calls the toolbar button "browserAction"; Chrome and Firefox on V3 use "action".
type BadgeApi = {
  setBadgeText(details: { text: string }): Promise<void> | void;
  setBadgeBackgroundColor(details: { color: string }): Promise<void> | void;
};

function badgeApi(): BadgeApi {
  const scope = browser as unknown as { action?: BadgeApi; browserAction?: BadgeApi };
  const api = scope.action ?? scope.browserAction;
  if (!api) throw new Error('No toolbar button API (action or browserAction) in this browser');
  return api;
}

/**
 * Shows a short text on the extension icon in the given background colour. The badge is global
 * (not per tab); the action API needs no permission.
 *
 * @example await showBadge('85%', '#f59e0b')
 */
export async function showBadge(text: string, backgroundColor: string): Promise<void> {
  const api = badgeApi();
  await api.setBadgeBackgroundColor({ color: backgroundColor });
  await api.setBadgeText({ text });
}

/** Removes the badge text from the extension icon. */
export async function clearBadge(): Promise<void> {
  await badgeApi().setBadgeText({ text: '' });
}
