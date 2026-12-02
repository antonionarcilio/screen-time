import { addDays, type LocalDayKey } from '@/core/reporting/local-calendar';
import { localDayOf } from '@/core/reporting/time-zone-days';

export const OBSERVED_PERIODS = ['last7days', 'last30days', 'retained'] as const;

/** The windows the Discover tab offers; `retained` is everything the retention has not deleted. */
export type ObservedPeriod = (typeof OBSERVED_PERIODS)[number];

/** Inclusive range of local days, in the same key format as the stored buckets. */
export interface ObservedDayRange {
  firstDay: LocalDayKey;
  lastDay: LocalDayKey;
}

const PERIOD_DAYS: Record<Exclude<ObservedPeriod, 'retained'>, number> = {
  last7days: 7,
  last30days: 30,
};

/**
 * The local days a period covers: "last N days" is the N calendar days ending today (today
 * included), counted in the user's time zone so it lines up with the buckets' local day keys.
 * Returns undefined for `retained`, which has no bound. Time and zone are passed in; the core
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
  return { firstDay: addDays(lastDay, 1 - PERIOD_DAYS[period]), lastDay };
}
