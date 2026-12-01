import { browser } from 'wxt/browser';

/**
 * Reads one raw value from session-scoped storage: it survives the background worker being
 * stopped and restarted, and is cleared when the browser closes. Callers must validate it.
 *
 * @example const stored = await readSessionValue('trackingState')
 */
export async function readSessionValue(key: string): Promise<unknown> {
  const stored = await browser.storage.session.get(key);
  return stored[key];
}

/** Writes one value to session-scoped storage. */
export async function writeSessionValue(key: string, value: unknown): Promise<void> {
  await browser.storage.session.set({ [key]: value });
}

/**
 * Calls `listener` whenever the key changes in session storage (written by the background worker
 * while a page is open). Returns the unsubscribe function.
 *
 * @example const stop = onSessionValueChanged('trackingState', reload)
 */
export function onSessionValueChanged(key: string, listener: () => void): () => void {
  const onChanged = (changes: Record<string, unknown>, areaName: string) => {
    if (areaName === 'session' && key in changes) listener();
  };
  browser.storage.onChanged.addListener(onChanged);
  return () => browser.storage.onChanged.removeListener(onChanged);
}
