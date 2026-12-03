import {
  effectiveAllowanceMilliseconds,
  type EnforceableLimit,
  type LimitStanding,
} from './limit-enforcement';
import { extraMinutesGrantedToday, type OverrideRecord } from './limit-overrides';
import { exhaustionInstantToday, usageTodayForLimit, type LimitUsageInput } from './limit-usage';
import { localDayOf } from '../reporting/time-zone-days';

/** Everything needed to judge any limit today, except the limit itself. */
export type StandingSources = Omit<LimitUsageInput, 'limit'> & {
  overrides: readonly OverrideRecord[];
};

/**
 * One limit with today's usage, the extra minutes granted today and the instant it was exhausted.
 * Shared by the enforcement (background) and the popup so both judge a limit the same way.
 *
 * @example const standing = standLimit({ rules, categoryIds, intervals, openInterval, overrides, now, timeZone }, limit)
 */
export function standLimit(
  sources: StandingSources,
  limit: EnforceableLimit & { extraMinutes: number },
): LimitStanding {
  const usageInput: LimitUsageInput = { ...sources, limit };
  const today = localDayOf(sources.now, sources.timeZone);
  const standing = {
    limit,
    usageMilliseconds: usageTodayForLimit(usageInput),
    // Extra minutes already granted today lift the allowance; exhaustedAt is computed against it.
    extraMinutes: extraMinutesGrantedToday(sources.overrides, limit, today),
    exhaustedAt: null,
  };
  const allowance = effectiveAllowanceMilliseconds(standing);
  return { ...standing, exhaustedAt: exhaustionInstantToday(usageInput, allowance) };
}
