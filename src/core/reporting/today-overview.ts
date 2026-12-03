import { compareWithYesterday, millisecondsSameTimeYesterday } from './day-comparison';
import type { DayComparison } from './day-comparison';
import { hourlyTotalsToday } from './hourly-totals';
import { readLocalClock } from './time-zone-days';
import {
  summarizeToday,
  type SummarizedInterval,
  type SummarizedOpenInterval,
  type SummarizedRule,
  type TodaySite,
} from './today-summary';

export interface TodayOverviewInput {
  /** Intervals of yesterday and today (anything older or newer is ignored). */
  intervals: readonly SummarizedInterval[];
  openInterval: SummarizedOpenInterval | null;
  rules: readonly SummarizedRule[];
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  timeZone: string;
  topSiteLimit: number;
}

export interface TodayOverview {
  totalMilliseconds: number;
  comparison: DayComparison;
  /** Counted milliseconds in each local hour of today, index 0 to 23. */
  hourlyMilliseconds: number[];
  /** The local hour that contains `now`, to highlight its bar. */
  currentHour: number;
  topSites: TodaySite[];
}

/**
 * Everything the popup's Today tab shows: the total with its comparison to yesterday, the hourly
 * bars and the top sites. Rules resolve here, at query time. Never reads the clock or storage.
 *
 * @example buildTodayOverview({ intervals, openInterval: null, rules, now, timeZone: 'UTC', topSiteLimit: 3 })
 */
export function buildTodayOverview(input: TodayOverviewInput): TodayOverview {
  const today = summarizeToday(input);
  return {
    totalMilliseconds: today.totalMilliseconds,
    comparison: compareWithYesterday(today.totalMilliseconds, millisecondsSameTimeYesterday(input)),
    hourlyMilliseconds: hourlyTotalsToday(input),
    currentHour: readLocalClock(input.now, input.timeZone).hour,
    topSites: today.sites,
  };
}
