import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { Limit } from '@/schemas/limit';
import type { LimitUsagesState } from '@/ui/hooks/use-limit-usages';
import { findTargetName } from '@/ui/features/limits/limit-target-choice';

export interface BlockingLimit {
  limit: Limit;
  /** Display name of the site or category the limit applies to. */
  targetName: string | undefined;
  usageMilliseconds: number;
  /** The site the limit blocks (for a category, its first site), for the home-page fallback. */
  blockedHostname: string | null;
}

// A category has no single site, so its home-page fallback uses the first site of the category
// (by pattern): a stable, real place of the category rather than nowhere to go after an exit.
function findBlockedHostname(limit: Limit, rules: readonly MonitoringRule[]): string | null {
  const { kind, id } = limit.target;
  if (kind === 'rule') return rules.find((rule) => rule.id === id)?.hostnamePattern ?? null;
  const patterns = rules
    .filter((rule) => rule.categoryId === id)
    .map((rule) => rule.hostnamePattern)
    .sort();
  return patterns[0] ?? null;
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
