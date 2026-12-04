import { findMatchingRule, type HostnameRule } from '../monitoring-rules/matching';
import { isLimitExhausted, limitDayBounds, type LimitTargetReference } from './limit-usage';

const MILLISECONDS_PER_MINUTE = 60_000;

export interface EnforceableLimit {
  id: string;
  target: LimitTargetReference;
  allowanceMinutes: number;
  enabled: boolean;
  /** Warn at this many minutes left; absent keeps the default share of the allowance. */
  warningMinutes?: number;
}

export interface EnforceableRule extends HostnameRule {
  id: string;
  /** Optional: rules stored before categories existed have none. */
  categoryId?: string;
}

/** One limit with what is needed to judge it: today's usage and the extra minutes granted today. */
export interface LimitStanding {
  limit: EnforceableLimit;
  /** Milliseconds used today, the interval in progress included. */
  usageMilliseconds: number;
  /** Minutes granted today on top of the allowance; 0 until soft overrides exist. */
  extraMinutes: number;
  /**
   * The instant today (epoch milliseconds) at which the usage reached the effective allowance,
   * or null while it has not. It orders exhausted limits for the first-to-exhaust rule.
   */
  exhaustedAt: number | null;
}

export type EnforcementDecision =
  | {
      action: 'allow';
      /**
       * Epoch milliseconds at which the nearest limit would run out if time keeps counting from
       * now, or null when nothing can run out before the day ends (no limit, or the allowance
       * outlasts the day: usage starts again at midnight).
       */
      exhaustsAt: number | null;
    }
  | {
      action: 'block';
      limitId: string;
      reason: 'allowance-exhausted';
      usageMilliseconds: number;
      /** Effective allowance: the base allowance plus the extra minutes granted today. */
      allowanceMilliseconds: number;
    };

export interface EnforcementInput {
  standings: readonly LimitStanding[];
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  /** IANA time zone whose midnight ends the day, such as "America/Sao_Paulo". */
  timeZone: string;
}

function targetsRule(
  limit: EnforceableLimit,
  rule: EnforceableRule,
  categoryIds: readonly string[],
) {
  if (limit.target.kind === 'rule') return limit.target.id === rule.id;
  // A category that no longer exists budgets nothing: its rules count as uncategorized.
  return rule.categoryId === limit.target.id && categoryIds.includes(limit.target.id);
}

/**
 * The enabled limits that apply to a hostname: the limit of the rule that covers it (the rule's
 * subdomains included, most specific rule first, exactly like tracking) and the limit of that
 * rule's category, resolved now so moving a site to another category moves its budget. A paused
 * limit never applies, and a hostname outside every enabled rule has none.
 *
 * @example applicableLimits('m.facebook.com', limits, rules, categoryIds) // site limit and category limit
 */
export function applicableLimits<Limit extends EnforceableLimit>(
  hostname: string,
  limits: readonly Limit[],
  rules: readonly EnforceableRule[],
  categoryIds: readonly string[],
): Limit[] {
  const rule = findMatchingRule(rules, hostname);
  if (rule === undefined) return [];
  return limits.filter((limit) => limit.enabled && targetsRule(limit, rule, categoryIds));
}

/** The allowance in force today: the base allowance plus the extra minutes granted today. */
export function effectiveAllowanceMilliseconds(standing: LimitStanding): number {
  return (standing.limit.allowanceMinutes + standing.extraMinutes) * MILLISECONDS_PER_MINUTE;
}

function isStandingExhausted(standing: LimitStanding): boolean {
  const effectiveLimit = {
    allowanceMinutes: standing.limit.allowanceMinutes + standing.extraMinutes,
    enabled: standing.limit.enabled,
  };
  return isLimitExhausted(effectiveLimit, standing.usageMilliseconds);
}

function earliestExhaustionAt(input: EnforcementInput): number | null {
  const remaining = input.standings
    .filter((standing) => standing.limit.enabled)
    .map((standing) => effectiveAllowanceMilliseconds(standing) - standing.usageMilliseconds);
  if (remaining.length === 0) return null;
  const exhaustsAt = input.now + Math.min(...remaining);
  // After midnight the usage restarts from zero, so an alarm past the day end would be a lie.
  return exhaustsAt < limitDayBounds(input.now, input.timeZone).end ? exhaustsAt : null;
}

// Earliest exhaustion first; a tie goes to the site limit (the more specific budget), then to the
// lower limit id, so the same input always names the same limit.
function compareExhaustion(now: number) {
  return (first: LimitStanding, second: LimitStanding): number => {
    const byInstant = (first.exhaustedAt ?? now) - (second.exhaustedAt ?? now);
    if (byInstant !== 0) return byInstant;
    const bySpecificity =
      Number(first.limit.target.kind === 'category') -
      Number(second.limit.target.kind === 'category');
    if (bySpecificity !== 0) return bySpecificity;
    return first.limit.id < second.limit.id ? -1 : 1;
  };
}

/**
 * Decides whether the applicable limits block the site now. Of the exhausted enabled limits, the
 * one whose usage reached its effective allowance FIRST (smallest `exhaustedAt`) blocks and is
 * named; see compareExhaustion for ties. Otherwise the site is allowed and the moment the nearest
 * limit would run out is reported so the caller can schedule a single alarm for it. Never reads
 * the clock, storage or any browser API.
 *
 * @example decideLimitEnforcement({ standings, now, timeZone: 'UTC' }) // { action: 'block', limitId, ... }
 */
export function decideLimitEnforcement(input: EnforcementInput): EnforcementDecision {
  const [first] = input.standings.filter(isStandingExhausted).sort(compareExhaustion(input.now));
  if (first === undefined) return { action: 'allow', exhaustsAt: earliestExhaustionAt(input) };
  return {
    action: 'block',
    limitId: first.limit.id,
    reason: 'allowance-exhausted',
    usageMilliseconds: first.usageMilliseconds,
    allowanceMilliseconds: effectiveAllowanceMilliseconds(first),
  };
}
