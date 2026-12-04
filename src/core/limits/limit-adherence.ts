import { extraMinutesGrantedToday, isIgnoredToday, type OverrideRecord } from './limit-overrides';
import {
  allowanceMilliseconds,
  exhaustionInstantToday,
  usageTodayForLimit,
  type LimitUsageInput,
  type UsageInterval,
  type UsageRule,
} from './limit-usage';
import { findUnlimitedSite, type UnlimitedSite } from './unlimited-site';
import type { LocalDayKey } from '../reporting/local-calendar';
import { startOfLocalDay } from '../reporting/time-zone-days';

const MILLISECONDS_PER_MINUTE = 60_000;

export type AdherenceDayState = 'within' | 'reached' | 'reached-extra' | 'unused';

export interface AdherenceLimit {
  id: string;
  target: { kind: 'rule' | 'category'; id: string };
  allowanceMinutes: number;
  extraMinutes: number;
  enabled: boolean;
}

export interface AdherenceInput {
  limits: readonly AdherenceLimit[];
  rules: readonly (UsageRule & { displayName: string })[];
  categories: readonly { id: string; name: string }[];
  /** Closed intervals of the window; the caller closes the one in progress at "now". */
  intervals: readonly UsageInterval[];
  overrides: readonly OverrideRecord[];
  /** The days judged, oldest first. */
  days: readonly LocalDayKey[];
  timeZone: string;
}

export interface LimitAdherenceRow {
  limitId: string;
  targetName: string;
  targetKind: 'rule' | 'category';
  allowanceMinutes: number;
  /** Mean daily usage over every day of the window, days without use included. */
  averageUsedMilliseconds: number;
  dayStates: AdherenceDayState[];
  /** Mean local time the allowance ran out, in minutes since midnight; null when it never did. */
  averageReachedMinuteOfDay: number | null;
  extraMinutes: number;
  /** The situation on the last day of the window. */
  status: 'within' | 'reached';
}

export interface LimitExhaustionSummary {
  targetName: string;
  exhaustedDays: number;
  averageMinuteOfDay: number;
  extraMinutes: number;
}

export interface LimitAdherence {
  rows: LimitAdherenceRow[];
  /** Enabled limits times days of the window. */
  limitDays: number;
  daysWithinLimit: number;
  periodDays: number;
  /** Minutes of extra time taken over the window, all limits together. */
  extraMinutes: number;
  /** Limit-days on which the allowance was reached. */
  reachedLimitDays: number;
  exhaustions: LimitExhaustionSummary[];
  unlimitedSite: UnlimitedSite | null;
}

interface DayOutcome {
  state: AdherenceDayState;
  usageMilliseconds: number;
  extraMinutes: number;
  /** Minutes after local midnight at which the allowance ran out; null when it did not. */
  reachedMinuteOfDay: number | null;
}

function stateOf(usage: number, reached: boolean, tookExtra: boolean): AdherenceDayState {
  if (reached) return tookExtra ? 'reached-extra' : 'reached';
  return usage === 0 ? 'unused' : 'within';
}

function usageInputFor(input: AdherenceInput, limit: AdherenceLimit, dayStart: number) {
  const usageInput: LimitUsageInput = {
    limit,
    rules: input.rules,
    categoryIds: input.categories.map((category) => category.id),
    intervals: input.intervals,
    openInterval: null,
    now: dayStart,
    timeZone: input.timeZone,
  };
  return usageInput;
}

function judgeDay(input: AdherenceInput, limit: AdherenceLimit, day: LocalDayKey): DayOutcome {
  const dayStart = startOfLocalDay(day, input.timeZone);
  const usageInput = usageInputFor(input, limit, dayStart);
  const usage = usageTodayForLimit(usageInput);
  const allowance = allowanceMilliseconds(limit);
  const extraMinutes = extraMinutesGrantedToday(input.overrides, limit, day);
  const reachedAt = usage >= allowance ? exhaustionInstantToday(usageInput, allowance) : null;
  const tookExtra = extraMinutes > 0 || isIgnoredToday(input.overrides, limit.id, day);
  return {
    state: stateOf(usage, reachedAt !== null, tookExtra),
    usageMilliseconds: usage,
    extraMinutes,
    reachedMinuteOfDay:
      reachedAt === null ? null : (reachedAt - dayStart) / MILLISECONDS_PER_MINUTE,
  };
}

function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function targetNameOf(input: AdherenceInput, limit: AdherenceLimit): string {
  const { target } = limit;
  const name =
    target.kind === 'rule'
      ? input.rules.find((rule) => rule.id === target.id)?.displayName
      : input.categories.find((category) => category.id === target.id)?.name;
  return name ?? target.id;
}

const isReached = (state: AdherenceDayState) => state === 'reached' || state === 'reached-extra';

function toRow(input: AdherenceInput, limit: AdherenceLimit): LimitAdherenceRow {
  const outcomes = input.days.map((day) => judgeDay(input, limit, day));
  const reachedMinutes = outcomes.flatMap((outcome) => outcome.reachedMinuteOfDay ?? []);
  const lastState = outcomes[outcomes.length - 1]?.state;
  return {
    limitId: limit.id,
    targetName: targetNameOf(input, limit),
    targetKind: limit.target.kind,
    allowanceMinutes: limit.allowanceMinutes,
    averageUsedMilliseconds: mean(outcomes.map((outcome) => outcome.usageMilliseconds)),
    dayStates: outcomes.map((outcome) => outcome.state),
    averageReachedMinuteOfDay: reachedMinutes.length === 0 ? null : mean(reachedMinutes),
    extraMinutes: outcomes.reduce((sum, outcome) => sum + outcome.extraMinutes, 0),
    status: lastState !== undefined && isReached(lastState) ? 'reached' : 'within',
  };
}

function toExhaustions(rows: readonly LimitAdherenceRow[]): LimitExhaustionSummary[] {
  return rows.flatMap((row) => {
    const exhaustedDays = row.dayStates.filter(isReached).length;
    if (exhaustedDays === 0 || row.averageReachedMinuteOfDay === null) return [];
    return [
      {
        targetName: row.targetName,
        exhaustedDays,
        averageMinuteOfDay: row.averageReachedMinuteOfDay,
        extraMinutes: row.extraMinutes,
      },
    ];
  });
}

/**
 * How the enabled limits held up over a window of days: per limit the state of every day (within,
 * reached, reached with extra time taken, or unused), the mean usage, the mean time the allowance
 * ran out and the extra minutes; plus the totals the score, the extra-minutes card and the AI
 * prompt read. Days before today are judged against the limits as they are today (limits keep no
 * history). Usage is measured exactly like the enforcement does, one local day at a time.
 *
 * @example summarizeLimitAdherence({ limits, rules, categories, intervals, overrides, days, timeZone }).daysWithinLimit
 */
export function summarizeLimitAdherence(input: AdherenceInput): LimitAdherence {
  const rows = input.limits.filter((limit) => limit.enabled).map((limit) => toRow(input, limit));
  const states = rows.flatMap((row) => row.dayStates);
  return {
    rows,
    limitDays: states.length,
    daysWithinLimit: states.filter((state) => !isReached(state)).length,
    periodDays: input.days.length,
    extraMinutes: rows.reduce((sum, row) => sum + row.extraMinutes, 0),
    reachedLimitDays: states.filter(isReached).length,
    exhaustions: toExhaustions(rows),
    unlimitedSite: findUnlimitedSite({
      ...input,
      categoryIds: input.categories.map((category) => category.id),
    }),
  };
}
