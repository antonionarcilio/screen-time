import { readLocalValue, writeLocalValue, onLocalValueChanged } from '@/platform/local-storage';
import { limitListSchema, type Limit } from '@/schemas/limit';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { createMutationQueue } from './mutation-queue';

export const LIMITS_STORAGE_KEY = 'limits';

/**
 * One queue for every writer of the limits key: the limits repository and the rule and category
 * removals (which drop the limits that point to them) must not overwrite each other.
 */
export const enqueueLimitMutation = createMutationQueue();

/** Stored limits, validated on every read. An empty store means no limits yet. */
export async function listLimits(): Promise<Limit[]> {
  const stored = await readLocalValue(LIMITS_STORAGE_KEY);
  if (stored === undefined) return [];
  return parseOrThrow(limitListSchema, stored, 'stored limits');
}

/** Validates the whole list before writing it, so a bug upstream can never persist a bad limit. */
export async function saveLimits(limits: readonly Limit[]): Promise<void> {
  const validLimits = parseOrThrow(limitListSchema, limits, 'limits to save');
  await writeLocalValue(LIMITS_STORAGE_KEY, validLimits);
}

/** The limits to store after a site or category is deleted: everything that does not point to it. */
export function limitsWithoutTarget(limits: readonly Limit[], target: Limit['target']): Limit[] {
  return limits.filter(
    (limit) => limit.target.kind !== target.kind || limit.target.id !== target.id,
  );
}

/** Subscribes to limit changes from any extension context. Returns the unsubscribe function. */
export function onLimitsChanged(listener: () => void): () => void {
  return onLocalValueChanged(LIMITS_STORAGE_KEY, listener);
}
