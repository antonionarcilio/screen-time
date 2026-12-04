import type { LimitOverride, LimitOverrideKind } from '@/schemas/limit-override';
import { addDays } from '@/core/reporting/local-calendar';
import { listLimits } from './limit-store';
import {
  enqueueLimitOverrideMutation,
  readStoredOverrides,
  saveOverrides,
} from './limit-override-store';

export { onLimitOverridesChanged } from './limit-override-store';

/**
 * How many days of overrides are kept after their own day. Enforcement only reads the current
 * day's; the rest is the history the Reports tab shows as extra minutes taken (the "Minutes
 * extra" card and the adherence table), so it is bounded instead of growing for ever.
 */
export const OVERRIDE_HISTORY_DAYS = 31;

function ofDay(overrides: readonly LimitOverride[], day: string): LimitOverride[] {
  return overrides.filter((override) => override.day === day);
}

// Local day keys sort as text, so a string comparison is a date comparison.
function withinHistory(overrides: readonly LimitOverride[], day: string): LimitOverride[] {
  const oldestKept = addDays(day, -OVERRIDE_HISTORY_DAYS);
  return overrides.filter((override) => override.day >= oldestKept);
}

// Cleanup on read: the rows older than the history are dropped from storage in the background, so
// the store never grows even when nothing is written. The caller does not wait for it.
function pruneInBackground(day: string): void {
  void enqueueLimitOverrideMutation(async () => {
    const stored = await readStoredOverrides();
    const kept = withinHistory(stored, day);
    if (kept.length !== stored.length) await saveOverrides(kept);
  }).catch(() => undefined);
}

/**
 * The overrides taken on `day` (a local day key such as "2026-01-15"). Overrides older than the
 * history window are discarded from storage shortly after.
 *
 * @example const overrides = await listOverridesOfDay('2026-01-15')
 */
export async function listOverridesOfDay(day: string): Promise<LimitOverride[]> {
  const stored = await readStoredOverrides();
  if (withinHistory(stored, day).length !== stored.length) pruneInBackground(day);
  return ofDay(stored, day);
}

/**
 * The overrides taken from `firstDay` on, up to `today` (a local day key), for the history of
 * extra minutes. Older ones are discarded from storage shortly after, as in `listOverridesOfDay`.
 *
 * @example const overrides = await listOverridesSince('2026-01-09', '2026-01-15')
 */
export async function listOverridesSince(
  firstDay: string,
  today: string,
): Promise<LimitOverride[]> {
  const stored = await readStoredOverrides();
  if (withinHistory(stored, today).length !== stored.length) pruneInBackground(today);
  return stored.filter((override) => override.day >= firstDay);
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
    const kept = withinHistory(await readStoredOverrides(), input.day);
    await saveOverrides([...kept, input]);
  });
}
