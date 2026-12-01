import { onLocalValueChanged, readLocalValue, writeLocalValue } from '@/platform/local-storage';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { settingsChangeSchema, settingsSchema, type Settings } from '@/schemas/settings';
import { createMutationQueue } from './mutation-queue';

export const SETTINGS_STORAGE_KEY = 'settings';
const enqueueMutation = createMutationQueue();

/** Stored settings, validated on every read; anything never saved reads as its default. */
export async function loadSettings(): Promise<Settings> {
  const stored = await readLocalValue(SETTINGS_STORAGE_KEY);
  return parseOrThrow(settingsSchema, stored ?? {}, 'stored settings');
}

/**
 * Changes some settings and keeps the rest. An invalid value throws an error naming the value and
 * the expected shape, and nothing is written.
 *
 * @example await updateSettings({ idleThresholdSeconds: 300 })
 */
export function updateSettings(change: unknown): Promise<Settings> {
  return enqueueMutation(async () => {
    const validChange = parseOrThrow(settingsChangeSchema, change, 'settings change');
    const updated = { ...(await loadSettings()), ...validChange };
    await writeLocalValue(SETTINGS_STORAGE_KEY, updated);
    return updated;
  });
}

/** Subscribes to settings changes from any extension context. Returns the unsubscribe function. */
export function onSettingsChanged(listener: () => void): () => void {
  return onLocalValueChanged(SETTINGS_STORAGE_KEY, listener);
}
