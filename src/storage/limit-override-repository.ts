import type { LimitOverride, LimitOverrideKind } from '@/schemas/limit-override';
import { listLimits } from './limit-store';
import {
  enqueueLimitOverrideMutation,
  readStoredOverrides,
  saveOverrides,
} from './limit-override-store';

export { onLimitOverridesChanged } from './limit-override-store';

function ofDay(overrides: readonly LimitOverride[], day: string): LimitOverride[] {
  return overrides.filter((override) => override.day === day);
}

// Cleanup on read: the stale rows are dropped from storage in the background, so the store never
// grows even when nothing is written. The caller does not wait for it.
function pruneInBackground(day: string): void {
  void enqueueLimitOverrideMutation(async () => {
    const stored = await readStoredOverrides();
    const current = ofDay(stored, day);
    if (current.length !== stored.length) await saveOverrides(current);
  }).catch(() => undefined);
}

/**
 * The overrides taken on `day` (a local day key such as "2026-01-15"). Overrides of any other day
 * are discarded, both from the answer and, shortly after, from storage.
 *
 * @example const overrides = await listOverridesOfDay('2026-01-15')
 */
export async function listOverridesOfDay(day: string): Promise<LimitOverride[]> {
  const stored = await readStoredOverrides();
  const current = ofDay(stored, day);
  if (current.length !== stored.length) pruneInBackground(day);
  return current;
}

async function requireSoftLimit(limitId: string): Promise<void> {
  const limit = (await listLimits()).find((candidate) => candidate.id === limitId);
  if (limit === undefined) {
    throw new Error(
      `Unknown limit: got id ${JSON.stringify(limitId)}, expected the id of an existing limit`,
    );
  }
  if (limit.mode === 'soft') return;
  throw new Error(
    `Limit ${JSON.stringify(limitId)} has mode "hard", expected a soft limit: a hard limit has no overrides`,
  );
}

/**
 * Records a soft-block decision for a limit on a day, and discards the overrides of other days in
 * the same write. Rejects an unknown limit and a hard one (a hard block has no exits).
 *
 * @example await recordLimitOverride({ limitId: limit.id, day: '2026-01-15', kind: 'extra-minutes' })
 */
export function recordLimitOverride(input: {
  limitId: string;
  day: string;
  kind: LimitOverrideKind;
}): Promise<void> {
  return enqueueLimitOverrideMutation(async () => {
    await requireSoftLimit(input.limitId);
    const current = ofDay(await readStoredOverrides(), input.day);
    await saveOverrides([...current, input]);
  });
}
