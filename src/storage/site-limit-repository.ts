import { limitsOfTarget } from '@/core/limits/limit-targets';
import {
  allowanceMinutesSchema,
  DEFAULT_EXTRA_MINUTES,
  type Limit,
  type LimitTarget,
} from '@/schemas/limit';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { requireExistingTarget } from './limit-repository';
import { enqueueLimitMutation, limitsWithoutTarget, listLimits, saveLimits } from './limit-store';

function siteTarget(ruleId: string): LimitTarget {
  return { kind: 'rule', id: ruleId };
}

async function createSoftLimit(ruleId: string, allowanceMinutes: number): Promise<Limit> {
  await requireExistingTarget(siteTarget(ruleId));
  return {
    id: crypto.randomUUID(),
    target: siteTarget(ruleId),
    allowanceMinutes,
    mode: 'soft',
    extraMinutes: DEFAULT_EXTRA_MINUTES,
    enabled: true,
  };
}

/**
 * Sets the daily allowance of a site's limit. An existing limit keeps its mode, extra minutes and
 * enabled flag; a site without one gets an enabled soft limit. An invalid allowance throws an
 * error naming the value and the expected shape.
 *
 * @example await setSiteAllowance(rule.id, 45)
 */
export function setSiteAllowance(ruleId: string, allowanceMinutes: unknown): Promise<void> {
  return enqueueLimitMutation(async () => {
    const validAllowance = parseOrThrow(
      allowanceMinutesSchema,
      allowanceMinutes,
      'daily allowance',
    );
    const limits = await listLimits();
    const [existing] = limitsOfTarget(limits, siteTarget(ruleId));
    if (!existing) {
      await saveLimits([...limits, await createSoftLimit(ruleId, validAllowance)]);
      return;
    }
    const updated = { ...existing, allowanceMinutes: validAllowance };
    await saveLimits(limits.map((limit) => (limit.id === existing.id ? updated : limit)));
  });
}

/**
 * Removes the limit that targets a site. Returns without error when the site has none.
 *
 * @example await removeSiteLimit(rule.id)
 */
export function removeSiteLimit(ruleId: string): Promise<void> {
  return enqueueLimitMutation(async () => {
    const limits = await listLimits();
    if (limitsOfTarget(limits, siteTarget(ruleId)).length === 0) return;
    await saveLimits(limitsWithoutTarget(limits, siteTarget(ruleId)));
  });
}
