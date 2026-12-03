import { isIgnoredToday } from '../limits/limit-overrides';
import { standLimit } from '../limits/limit-standing';
import { localDayOf } from '../reporting/time-zone-days';
import {
  describeStanding,
  type ActiveSiteLimit,
  type ActiveSiteLimitInput,
  type ActiveSiteLimitSource,
} from './active-site-limit';

export type LimitsOfTheDayInput = Omit<ActiveSiteLimitInput, 'hostname'>;

function targetExists(limit: ActiveSiteLimitSource, input: LimitsOfTheDayInput): boolean {
  const known = limit.target.kind === 'rule' ? input.rules : input.categories;
  return known.some((candidate) => candidate.id === limit.target.id);
}

/**
 * Every Limit that is in force today, for the popup's Limits tab: enabled, not ignored for
 * today and with an existing Target. Soonest to run out first. Usage, extra minutes and state
 * come from the same functions the enforcement and the Active site card use.
 *
 * @example const limits = listLimitsOfTheDay({ rules, categories, limits, overrides, intervals, openInterval, now, timeZone })
 */
export function listLimitsOfTheDay(input: LimitsOfTheDayInput): ActiveSiteLimit[] {
  const categoryIds = input.categories.map((category) => category.id);
  const today = localDayOf(input.now, input.timeZone);
  return input.limits
    .filter((limit) => limit.enabled && !isIgnoredToday(input.overrides, limit.id, today))
    .filter((limit) => targetExists(limit, input))
    .map((limit) => standLimit({ ...input, categoryIds }, limit))
    .map((standing) => describeStanding(standing, { ...input, hostname: '' }))
    .sort((first, second) => first.remainingMilliseconds - second.remainingMilliseconds);
}
