import { addDays } from '@/core/reporting/local-calendar';
import {
  FIXED_PERIOD_DAYS,
  resolveObservedDayRange,
  type ObservedDayRange,
  type ObservedPeriod,
} from './observed-period';

const DAYS_PER_WEEK = 7;

/**
 * The same days of the last `count` weeks, oldest first: each window runs from that week's Sunday
 * to the weekday of today, so the week in progress is never set against a longer, finished one.
 *
 * @example listComparableWeekWindows(Date.UTC(2026, 2, 11, 15), 'UTC', 2) // Wed 2026-03-11: [{ firstDay: '2026-03-01', lastDay: '2026-03-04' }, { firstDay: '2026-03-08', lastDay: '2026-03-11' }]
 */
export function listComparableWeekWindows(
  nowMilliseconds: number,
  timeZone: string,
  count: number,
): ObservedDayRange[] {
  const thisWeek = resolveObservedDayRange('thisWeek', nowMilliseconds, timeZone);
  if (thisWeek === undefined) throw new Error(`Cannot resolve this week for zone ${timeZone}`);
  return Array.from({ length: count }, (_, index) =>
    shiftRange(thisWeek, (index - count + 1) * DAYS_PER_WEEK),
  );
}

function shiftRange(range: ObservedDayRange, days: number): ObservedDayRange {
  return { firstDay: addDays(range.firstDay, days), lastDay: addDays(range.lastDay, days) };
}

/**
 * The window a period is compared against: this week against the same days of the week before,
 * "last N days" against the N days right before it. `retained` has nothing before it.
 *
 * @example previousObservedDayRange('last7days', Date.UTC(2026, 2, 11, 15), 'UTC') // { firstDay: '2026-03-01', lastDay: '2026-03-07' }
 */
export function previousObservedDayRange(
  period: ObservedPeriod,
  nowMilliseconds: number,
  timeZone: string,
): ObservedDayRange | undefined {
  if (period === 'retained') return undefined;
  const range = resolveObservedDayRange(period, nowMilliseconds, timeZone);
  if (range === undefined) return undefined;
  const length = period === 'thisWeek' ? DAYS_PER_WEEK : FIXED_PERIOD_DAYS[period];
  return shiftRange(range, -length);
}

/**
 * The first and last day that the windows cover together, for reading their buckets in one query.
 *
 * @example spanOfWindows(listComparableWeekWindows(now, 'UTC', 4)) // { firstDay: '2026-02-15', lastDay: '2026-03-11' }
 */
export function spanOfWindows(windows: readonly ObservedDayRange[]): ObservedDayRange {
  const first = windows[0];
  const last = windows[windows.length - 1];
  if (!first || !last)
    throw new Error('Invalid windows: got none, expected at least one day range');
  return { firstDay: first.firstDay, lastDay: last.lastDay };
}
