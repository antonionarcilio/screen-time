import type { LimitTargetReference } from './limit-usage';

/**
 * The limits that point to one site or category: what a delete of that target would remove.
 *
 * @example limitsOfTarget(limits, { kind: 'rule', id: rule.id }).length
 */
export function limitsOfTarget<Limit extends { target: LimitTargetReference }>(
  limits: readonly Limit[],
  target: LimitTargetReference,
): Limit[] {
  return limits.filter(
    (limit) => limit.target.kind === target.kind && limit.target.id === target.id,
  );
}
