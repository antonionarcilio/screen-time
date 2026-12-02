import { findMatchingRule } from '../monitoring-rules/matching';
import { addDays } from '../reporting/local-calendar';
import { localDayOf, startOfLocalDay } from '../reporting/time-zone-days';

const MILLISECONDS_PER_MINUTE = 60_000;

export interface LimitTargetReference {
  kind: 'rule' | 'category';
  id: string;
}

export interface LimitUsageSubject {
  target: LimitTargetReference;
}

export interface UsageRule {
  id: string;
  hostnamePattern: string;
  /** Optional: rules stored before categories existed have none. */
  categoryId?: string;
}

export interface UsageInterval {
  hostname: string;
  startedAt: number;
  endedAt: number;
}

export interface UsageOpenInterval {
  hostname: string;
  startedAt: number;
}

export interface LimitUsageInput {
  limit: LimitUsageSubject;
  rules: readonly UsageRule[];
  /** Ids of the categories that exist; a rule pointing to a deleted one counts as uncategorized. */
  categoryIds: readonly string[];
  intervals: readonly UsageInterval[];
  openInterval: UsageOpenInterval | null;
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  /** IANA time zone whose midnights bound the day, such as "America/Sao_Paulo". */
  timeZone: string;
}

export interface LimitDayBounds {
  /** Midnight that opens the local day, epoch milliseconds. */
  start: number;
  /** Midnight that closes it (exclusive), epoch milliseconds. */
  end: number;
}

/**
 * The local day that contains `now` in the given time zone, as UTC instants. Built from calendar
 * days (not +24h) so a daylight-saving day of 23 or 25 hours still ends at the next midnight.
 *
 * @example limitDayBounds(Date.now(), 'America/Sao_Paulo') // { start: <today 00:00>, end: <tomorrow 00:00> }
 */
export function limitDayBounds(now: number, timeZone: string): LimitDayBounds {
  const today = localDayOf(now, timeZone);
  return {
    start: startOfLocalDay(today, timeZone),
    end: startOfLocalDay(addDays(today, 1), timeZone),
  };
}

/** A limit's daily allowance in milliseconds (the base allowance, without extra minutes). */
export function allowanceMilliseconds(limit: { allowanceMinutes: number }): number {
  return limit.allowanceMinutes * MILLISECONDS_PER_MINUTE;
}

/**
 * True when an enabled limit has used up its allowance. A paused limit is never exhausted: it
 * does not apply. Extra minutes granted by overrides (a later issue) raise the allowance passed in.
 */
export function isLimitExhausted(
  limit: { allowanceMinutes: number; enabled: boolean },
  usageMilliseconds: number,
): boolean {
  return limit.enabled && usageMilliseconds >= allowanceMilliseconds(limit);
}

function clippedDuration(span: UsageInterval, bounds: LimitDayBounds): number {
  const clippedStart = Math.max(span.startedAt, bounds.start);
  const clippedEnd = Math.min(span.endedAt, bounds.end);
  return Math.max(0, clippedEnd - clippedStart);
}

// Disabled rules still name their history (like the reports): pausing a site must not move its
// past time out of the limit, only stop new time from being recorded.
function resolveRule(rules: readonly UsageRule[], hostname: string): UsageRule | undefined {
  return findMatchingRule(
    rules.map((rule) => ({ ...rule, enabled: true })),
    hostname,
  );
}

function belongsToTarget(input: LimitUsageInput, rule: UsageRule | undefined): boolean {
  if (rule === undefined) return false;
  const { target } = input.limit;
  if (target.kind === 'rule') return rule.id === target.id;
  return rule.categoryId === target.id && input.categoryIds.includes(target.id);
}

function listSpans(input: LimitUsageInput): UsageInterval[] {
  // The open interval has no end yet: it lasts until "now", so the figure grows while it runs.
  if (input.openInterval === null) return [...input.intervals];
  return [...input.intervals, { ...input.openInterval, endedAt: input.now }];
}

function targetSpans(input: LimitUsageInput): UsageInterval[] {
  return listSpans(input).filter((span) =>
    belongsToTarget(input, resolveRule(input.rules, span.hostname)),
  );
}

/**
 * Milliseconds used today against a limit: the time of the limit's site (every hostname its rule
 * matches, subdomains included) or the sum of the sites of its category, from stored intervals
 * plus the interval in progress, clipped to the local day. Rules and categories are resolved
 * here, at query time, exactly like the reports, so moving a site to another category moves its
 * time between budgets with no migration. Never reads the clock or any storage.
 *
 * @example usageTodayForLimit({ limit, rules, categoryIds, intervals, openInterval: null, now, timeZone: 'UTC' })
 */
export function usageTodayForLimit(input: LimitUsageInput): number {
  const bounds = limitDayBounds(input.now, input.timeZone);
  return targetSpans(input).reduce((total, span) => total + clippedDuration(span, bounds), 0);
}

/**
 * The instant today at which the limit's usage reached `allowanceMilliseconds` (the effective
 * allowance, extra minutes included), found by walking the target's time in chronological order;
 * null while it has not been reached. This is what the first-to-exhaust rule compares between a
 * site limit and a category limit. The open interval counts up to `now`.
 *
 * @example exhaustionInstantToday(input, 60 * 60_000) // the moment the 60th minute was used
 */
export function exhaustionInstantToday(
  input: LimitUsageInput,
  allowanceMilliseconds: number,
): number | null {
  const bounds = limitDayBounds(input.now, input.timeZone);
  let accumulated = 0;
  for (const span of targetSpans(input).sort((a, b) => a.startedAt - b.startedAt)) {
    const duration = clippedDuration(span, bounds);
    if (duration > 0 && accumulated + duration >= allowanceMilliseconds) {
      return Math.max(span.startedAt, bounds.start) + (allowanceMilliseconds - accumulated);
    }
    accumulated += duration;
  }
  return null;
}
