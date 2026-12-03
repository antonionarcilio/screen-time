import type { Limit } from '@/schemas/limit';
import { limitDraftSchema } from '@/schemas/limit';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { listCategories } from './category-repository';
import { enqueueLimitMutation, listLimits, saveLimits } from './limit-store';
import { listMonitoringRules } from './monitoring-rule-repository';

export { listLimits, onLimitsChanged } from './limit-store';

function requireLimit(limits: readonly Limit[], limitId: string): Limit {
  const limit = limits.find((candidate) => candidate.id === limitId);
  if (limit) return limit;
  const knownIds = limits.map((candidate) => candidate.id).join(', ') || '(none)';
  throw new Error(`Unknown limit: got id ${JSON.stringify(limitId)}, expected one of ${knownIds}`);
}

// A site must be monitored (and a category must exist) before it can have a limit.
// Exported for site-limit-repository, which runs inside the same mutation queue.
export async function requireExistingTarget(target: Limit['target']): Promise<void> {
  const known = target.kind === 'rule' ? await listMonitoringRules() : await listCategories();
  if (known.some((candidate) => candidate.id === target.id)) return;
  const kindName = target.kind === 'rule' ? 'monitored site' : 'category';
  throw new Error(
    `Unknown limit target: got ${kindName} id ${JSON.stringify(target.id)}, expected the id of an existing ${kindName}`,
  );
}

/**
 * Adds a limit for an existing site or category. An invalid allowance or extra minutes, an unknown
 * target or a second limit for the same target throws an error naming the offending value and the
 * expected shape.
 *
 * @example await addLimit({ target: { kind: 'rule', id: rule.id }, allowanceMinutes: 60, mode: 'soft', enabled: true })
 */
export function addLimit(draft: unknown): Promise<Limit> {
  return enqueueLimitMutation(async () => {
    const validDraft = parseOrThrow(limitDraftSchema, draft, 'limit');
    await requireExistingTarget(validDraft.target);
    const limits = await listLimits();
    const limit = { id: crypto.randomUUID(), ...validDraft };
    await saveLimits([...limits, limit]);
    return limit;
  });
}

/** Replaces the editable fields of a limit, keeping its id. The duplicate-target rule still applies. */
export function updateLimit(limitId: string, draft: unknown): Promise<Limit> {
  return enqueueLimitMutation(async () => {
    const limits = await listLimits();
    requireLimit(limits, limitId);
    const validDraft = parseOrThrow(limitDraftSchema, draft, 'limit');
    await requireExistingTarget(validDraft.target);
    const updated = { id: limitId, ...validDraft };
    await saveLimits(limits.map((limit) => (limit.id === limitId ? updated : limit)));
    return updated;
  });
}

/** Pauses or resumes a limit without deleting it. */
export function setLimitEnabled(limitId: string, enabled: boolean): Promise<Limit> {
  return enqueueLimitMutation(async () => {
    const limits = await listLimits();
    const updated = { ...requireLimit(limits, limitId), enabled };
    await saveLimits(limits.map((limit) => (limit.id === limitId ? updated : limit)));
    return updated;
  });
}

/** Deletes a limit (not its target). */
export function removeLimit(limitId: string): Promise<void> {
  return enqueueLimitMutation(async () => {
    const limits = await listLimits();
    requireLimit(limits, limitId);
    await saveLimits(limits.filter((limit) => limit.id !== limitId));
  });
}
