import {
  applicableLimits,
  decideLimitEnforcement,
  effectiveAllowanceMilliseconds,
  type EnforceableRule,
  type LimitStanding,
} from '../limits/limit-enforcement';
import { limitWarning } from '../limits/limit-warning';
import { isIgnoredToday, type OverrideRecord } from '../limits/limit-overrides';
import { standLimit } from '../limits/limit-standing';
import type { UsageInterval, UsageOpenInterval } from '../limits/limit-usage';
import { localDayOf } from '../reporting/time-zone-days';

export interface ActiveSiteLimitSource {
  id: string;
  target: { kind: 'rule' | 'category'; id: string };
  allowanceMinutes: number;
  mode: 'soft' | 'hard';
  extraMinutes: number;
  warningMinutes?: number;
  enabled: boolean;
}

export type ActiveSiteLimitState = 'ok' | 'near' | 'exhausted';

/** The Limit that is First-to-exhaust for the site, with what the popup shows about it. */
export interface ActiveSiteLimit {
  limitId: string;
  /** Whether the Target is the site's Monitoring rule or its Category. */
  kind: 'rule' | 'category';
  /** The rule's display name or the category's name: what the popup calls the budget. */
  targetName: string;
  mode: 'soft' | 'hard';
  /** The limit's own allowance, without the extra minutes granted today (what the editor changes). */
  baseAllowanceMinutes: number;
  /** Minutes one "more minutes" Override grants (the limit's own setting). */
  extraMinutes: number;
  /** The allowance in force today: the base allowance plus the extra minutes granted today. */
  allowanceMilliseconds: number;
  /** Counted time today against the Target (the whole Category for a category limit). */
  usedMilliseconds: number;
  remainingMilliseconds: number;
  state: ActiveSiteLimitState;
}

export interface ActiveSiteLimitInput {
  hostname: string;
  rules: readonly (EnforceableRule & { displayName: string })[];
  categories: readonly { id: string; name: string }[];
  limits: readonly ActiveSiteLimitSource[];
  overrides: readonly OverrideRecord[];
  intervals: readonly UsageInterval[];
  openInterval: UsageOpenInterval | null;
  now: number;
  timeZone: string;
}

function remainingOf(standing: LimitStanding): number {
  return Math.max(0, effectiveAllowanceMilliseconds(standing) - standing.usageMilliseconds);
}

// The one that runs out soonest; a tie goes to the site limit (the more specific budget), then to
// the lower id, the same tie-break the enforcement uses.
function compareRemaining(first: LimitStanding, second: LimitStanding): number {
  const byRemaining = remainingOf(first) - remainingOf(second);
  if (byRemaining !== 0) return byRemaining;
  const bySpecificity =
    Number(first.limit.target.kind === 'category') -
    Number(second.limit.target.kind === 'category');
  if (bySpecificity !== 0) return bySpecificity;
  return first.limit.id < second.limit.id ? -1 : 1;
}

function chooseFirstToExhaust(
  standings: readonly LimitStanding[],
  input: ActiveSiteLimitInput,
): LimitStanding | undefined {
  const decision = decideLimitEnforcement({ standings, now: input.now, timeZone: input.timeZone });
  // An exhausted limit is the one the enforcement names; otherwise the nearest to running out.
  if (decision.action === 'block') {
    return standings.find((standing) => standing.limit.id === decision.limitId);
  }
  return [...standings].sort(compareRemaining)[0];
}

function stateOf(standing: LimitStanding): ActiveSiteLimitState {
  const allowanceMilliseconds = effectiveAllowanceMilliseconds(standing);
  if (standing.usageMilliseconds >= allowanceMilliseconds) return 'exhausted';
  const warning = limitWarning({
    usageMilliseconds: standing.usageMilliseconds,
    allowanceMilliseconds,
    enabled: standing.limit.enabled,
    warningMinutes: standing.limit.warningMinutes,
  });
  return warning === null ? 'ok' : 'near';
}

function targetNameOf(limit: ActiveSiteLimitSource, input: ActiveSiteLimitInput): string {
  const named =
    limit.target.kind === 'rule'
      ? input.rules.find((rule) => rule.id === limit.target.id)?.displayName
      : input.categories.find((category) => category.id === limit.target.id)?.name;
  return named ?? limit.target.id;
}

function limitSettings(limit: ActiveSiteLimitSource) {
  const { mode, extraMinutes } = limit;
  return { mode, extraMinutes, baseAllowanceMinutes: limit.allowanceMinutes };
}

function requireLimit(limitId: string, input: ActiveSiteLimitInput): ActiveSiteLimitSource {
  const limit = input.limits.find((candidate) => candidate.id === limitId);
  if (limit !== undefined) return limit;
  throw new Error(
    `Unknown limit: got id ${JSON.stringify(limitId)}, expected one of the given limits`,
  );
}

/** Describes one standing the way the popup shows a limit. Exported for the limits of the day. */
export function describeStanding(
  standing: LimitStanding,
  input: ActiveSiteLimitInput,
): ActiveSiteLimit {
  const limit = requireLimit(standing.limit.id, input);
  return {
    limitId: limit.id,
    kind: limit.target.kind,
    targetName: targetNameOf(limit, input),
    ...limitSettings(limit),
    allowanceMilliseconds: effectiveAllowanceMilliseconds(standing),
    usedMilliseconds: standing.usageMilliseconds,
    remainingMilliseconds: remainingOf(standing),
    state: stateOf(standing),
  };
}

/**
 * The Limit that is First-to-exhaust for a hostname today, or null when none applies (no enabled
 * limit, an unmonitored site, a category that no longer exists, or every limit ignored for today).
 * Applicability, usage, extra minutes and exhaustion order come from the same functions the
 * enforcement uses, so the popup never disagrees with the block.
 *
 * @example const limit = findFirstToExhaustLimit({ hostname, rules, categories, limits, overrides, intervals, openInterval, now, timeZone })
 */
export function findFirstToExhaustLimit(input: ActiveSiteLimitInput): ActiveSiteLimit | null {
  const categoryIds = input.categories.map((category) => category.id);
  const today = localDayOf(input.now, input.timeZone);
  const standings = applicableLimits(input.hostname, input.limits, input.rules, categoryIds)
    .filter((limit) => !isIgnoredToday(input.overrides, limit.id, today))
    .map((limit) => standLimit({ ...input, categoryIds }, limit));
  const chosen = chooseFirstToExhaust(standings, input);
  return chosen === undefined ? null : describeStanding(chosen, input);
}
