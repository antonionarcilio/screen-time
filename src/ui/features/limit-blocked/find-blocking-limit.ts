import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { Limit } from '@/schemas/limit';
import type { LimitUsagesState } from '@/ui/hooks/use-limit-usages';
import { findTargetName } from '@/ui/features/limits/limit-target-choice';

export interface BlockingLimit {
  limit: Limit;
  /** Display name of the site (or, later, the category) the limit applies to. */
  targetName: string | undefined;
  usageMilliseconds: number;
  /** The site the limit blocks, for the home-page fallback; null for a category (no single site). */
  blockedHostname: string | null;
}

function findBlockedHostname(limit: Limit, rules: readonly MonitoringRule[]): string | null {
  if (limit.target.kind !== 'rule') return null;
  const targetId = limit.target.id;
  return rules.find((rule) => rule.id === targetId)?.hostnamePattern ?? null;
}

/** The limit named by the page address, with its target's name and today's usage; null if gone. */
export function findBlockingLimit(
  state: Extract<LimitUsagesState, { status: 'ready' }>,
  limitId: string | null,
): BlockingLimit | null {
  const limit = state.limits.find((candidate) => candidate.id === limitId);
  if (limit === undefined) return null;
  return {
    limit,
    targetName: findTargetName(limit.target, state.rules, state.categories),
    usageMilliseconds: state.usageByLimitId.get(limit.id) ?? 0,
    blockedHostname: findBlockedHostname(limit, state.rules),
  };
}
