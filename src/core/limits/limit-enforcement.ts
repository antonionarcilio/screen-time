import { findMatchingRule, type HostnameRule } from '../monitoring-rules/matching';
import { isLimitExhausted, limitDayBounds, type LimitTargetReference } from './limit-usage';

const MILLISECONDS_PER_MINUTE = 60_000;

export interface EnforceableLimit {
  id: string;
  target: LimitTargetReference;
  allowanceMinutes: number;
  enabled: boolean;
}

export interface EnforceableRule extends HostnameRule {
  id: string;
}

/** One limit with what is needed to judge it: today's usage and the extra minutes granted today. */
export interface LimitStanding {
  limit: EnforceableLimit;
  /** Milliseconds used today, the interval in progress included. */
  usageMilliseconds: number;
  /** Minutes granted today on top of the allowance; 0 until soft overrides exist. */
  extraMinutes: number;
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

/**
 * The enabled site limits that apply to a hostname: the limit of the rule that covers it (the
 * rule's subdomains included, most specific rule first, exactly like tracking). A paused limit
 * never applies, and a hostname outside every enabled rule has none. Category limits join this
 * list in a later issue.
 *
 * @example applicableSiteLimits('m.facebook.com', limits, rules) // the limit of the facebook.com rule
 */
export function applicableSiteLimits<Limit extends EnforceableLimit>(
  hostname: string,
  limits: readonly Limit[],
  rules: readonly EnforceableRule[],
): Limit[] {
  const rule = findMatchingRule(rules, hostname);
  if (rule === undefined) return [];
  return limits.filter(
    (limit) => limit.enabled && limit.target.kind === 'rule' && limit.target.id === rule.id,
  );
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

/**
 * Decides whether the applicable limits block the site now. The first exhausted enabled limit in
 * the list blocks (the first-to-exhaust rule across site and category arrives with category
 * limits); otherwise the site is allowed and the moment the nearest limit would run out is
 * reported so the caller can schedule a single alarm for it. Never reads the clock, storage or
 * any browser API.
 *
 * @example decideLimitEnforcement({ standings, now, timeZone: 'UTC' }) // { action: 'block', limitId, ... }
 */
export function decideLimitEnforcement(input: EnforcementInput): EnforcementDecision {
  const exhausted = input.standings.find(isStandingExhausted);
  if (exhausted === undefined) return { action: 'allow', exhaustsAt: earliestExhaustionAt(input) };
  return {
    action: 'block',
    limitId: exhausted.limit.id,
    reason: 'allowance-exhausted',
    usageMilliseconds: exhausted.usageMilliseconds,
    allowanceMilliseconds: effectiveAllowanceMilliseconds(exhausted),
  };
}
