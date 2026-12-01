import { browser } from 'wxt/browser';

/**
 * Reads one raw value from extension local storage. Callers must validate it: storage can hold
 * anything written by an older version or by hand.
 *
 * @example const stored = await readLocalValue('monitoringRules')
 */
export async function readLocalValue(key: string): Promise<unknown> {
  const stored = await browser.storage.local.get(key);
  return stored[key];
}

/** Writes one value to extension local storage (config lives here, not in IndexedDB). */
export async function writeLocalValue(key: string, value: unknown): Promise<void> {
  await browser.storage.local.set({ [key]: value });
}

/**
 * Calls `listener` whenever the key changes in local storage, including changes made by other
 * extension pages or the background worker. Returns the unsubscribe function.
 *
 * @example const stop = onLocalValueChanged('monitoringRules', reload)
 */
export function onLocalValueChanged(key: string, listener: () => void): () => void {
  const onChanged = (changes: Record<string, unknown>, areaName: string) => {
    if (areaName === 'local' && key in changes) listener();
  };
  browser.storage.onChanged.addListener(onChanged);
  return () => browser.storage.onChanged.removeListener(onChanged);
}

/**
 * Writes several keys in one `storage.local.set` call, which the browser applies as a single
 * operation: either all keys change or none does.
 *
 * @example await writeLocalValues({ categories: [], settings: {} })
 */
export async function writeLocalValues(entries: Record<string, unknown>): Promise<void> {
  await browser.storage.local.set(entries);
}

/** Removes keys from extension local storage; keys that do not exist are ignored. */
export async function removeLocalValues(keys: string[]): Promise<void> {
  await browser.storage.local.remove(keys);
}
