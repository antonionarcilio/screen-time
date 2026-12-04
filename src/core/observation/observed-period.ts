import { addDays, type LocalDayKey } from '@/core/reporting/local-calendar';
import { currentWeekStart } from '@/core/reporting/local-week';
import { localDayOf } from '@/core/reporting/time-zone-days';

export const OBSERVED_PERIODS = ['thisWeek', 'last7days', 'last30days', 'retained'] as const;

/**
 * The windows the Discover tab offers; `thisWeek` runs from the Sunday that starts the week to
 * today, and `retained` is everything the retention has not deleted.
 */
export type ObservedPeriod = (typeof OBSERVED_PERIODS)[number];

/** Inclusive range of local days, in the same key format as the stored buckets. */
export interface ObservedDayRange {
  firstDay: LocalDayKey;
  lastDay: LocalDayKey;
}

/** Days of the windows that have a fixed length (this week's length depends on the weekday). */
export const FIXED_PERIOD_DAYS = {
  last7days: 7,
  last30days: 30,
} as const;

/**
 * The local days a period covers: "last N days" is the N calendar days ending today (today
 * included), counted in the user's time zone so it lines up with the buckets' local day keys.
 * "This week" starts on the Sunday of the local week. Returns undefined for `retained`, which has no bound. Time and zone are passed in; the core
 * never reads the clock.
 *
 * @example resolveObservedDayRange('last7days', Date.UTC(2026, 0, 15, 12), 'UTC') // { firstDay: '2026-01-09', lastDay: '2026-01-15' }
 */
export function resolveObservedDayRange(
  period: ObservedPeriod,
  nowMilliseconds: number,
  timeZone: string,
): ObservedDayRange | undefined {
  if (period === 'retained') return undefined;
  const lastDay = localDayOf(nowMilliseconds, timeZone);
  if (period === 'thisWeek') {
    return { firstDay: currentWeekStart(nowMilliseconds, timeZone), lastDay };
  }
  return { firstDay: addDays(lastDay, 1 - FIXED_PERIOD_DAYS[period]), lastDay };
}
