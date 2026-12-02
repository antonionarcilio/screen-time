import { onLocalValueChanged, readLocalValue, writeLocalValue } from '@/platform/local-storage';
import { limitOverrideListSchema, type LimitOverride } from '@/schemas/limit-override';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { createMutationQueue } from './mutation-queue';

/**
 * Not part of the backup on purpose: a backup carries budgets, not today's temporary decisions
 * (see buildBackupDocument, which never reads this key).
 */
export const LIMIT_OVERRIDES_STORAGE_KEY = 'limitOverrides';

export const enqueueLimitOverrideMutation = createMutationQueue();

/** Every stored override, validated on every read. An empty store means none yet. */
export async function readStoredOverrides(): Promise<LimitOverride[]> {
  const stored = await readLocalValue(LIMIT_OVERRIDES_STORAGE_KEY);
  if (stored === undefined) return [];
  return parseOrThrow(limitOverrideListSchema, stored, 'stored limit overrides');
}

export async function saveOverrides(overrides: readonly LimitOverride[]): Promise<void> {
  const validOverrides = parseOrThrow(
    limitOverrideListSchema,
    overrides,
    'limit overrides to save',
  );
  await writeLocalValue(LIMIT_OVERRIDES_STORAGE_KEY, validOverrides);
}

/** Subscribes to override changes from any extension context. Returns the unsubscribe function. */
export function onLimitOverridesChanged(listener: () => void): () => void {
  return onLocalValueChanged(LIMIT_OVERRIDES_STORAGE_KEY, listener);
}
