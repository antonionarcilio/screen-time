import { limitDayBounds } from '../limits/limit-usage';
import { addDays } from './local-calendar';
import type { TimeSpan } from './hour-splitting';
import { localDayOf, startOfLocalDay } from './time-zone-days';

export interface DayComparison {
  direction: 'up' | 'down' | 'same' | 'unavailable';
  /** Whole percent of the difference relative to yesterday; 0 when unavailable or the same. */
  percent: number;
}

export interface YesterdayWindowInput {
  intervals: readonly TimeSpan[];
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  timeZone: string;
}

/**
 * Today against yesterday as the popup shows it: direction and rounded percent. Without time
 * yesterday there is nothing to compare, so the result is "unavailable".
 *
 * @example compareWithYesterday(94 * 60_000, 100 * 60_000) // { direction: 'down', percent: 6 }
 */
export function compareWithYesterday(
  todayMilliseconds: number,
  yesterdayMilliseconds: number,
): DayComparison {
  if (yesterdayMilliseconds <= 0) return { direction: 'unavailable', percent: 0 };
  const difference = todayMilliseconds - yesterdayMilliseconds;
  const percent = Math.round((Math.abs(difference) / yesterdayMilliseconds) * 100);
  if (percent === 0) return { direction: 'same', percent: 0 };
  return { direction: difference > 0 ? 'up' : 'down', percent };
}

/**
 * Yesterday from midnight up to the same time of day as `now`, the span today is compared against.
 *
 * @example yesterdayWindow({ intervals: [], now, timeZone: 'UTC' }) // { start: <yesterday 00:00>, end: <yesterday, same time> }
 */
export function yesterdayWindow(input: Pick<YesterdayWindowInput, 'now' | 'timeZone'>): {
  start: number;
  end: number;
} {
  const today = limitDayBounds(input.now, input.timeZone);
  const start = startOfLocalDay(addDays(localDayOf(input.now, input.timeZone), -1), input.timeZone);
  // WHY the same elapsed time: today is still running, so comparing it with all of yesterday
  // would read "down" for most of the day.
  return { start, end: Math.min(start + (input.now - today.start), today.start) };
}

/**
 * Counted time yesterday up to the same time of day as `now` (yesterday's open interval does not
 * exist: it was closed when the day ended), the figure today is compared against.
 *
 * @example millisecondsSameTimeYesterday({ intervals, now, timeZone: 'UTC' })
 */
export function millisecondsSameTimeYesterday(input: YesterdayWindowInput): number {
  const window = yesterdayWindow(input);
  return input.intervals.reduce((total, span) => {
    const overlap = Math.min(span.endedAt, window.end) - Math.max(span.startedAt, window.start);
    return total + Math.max(0, overlap);
  }, 0);
}
