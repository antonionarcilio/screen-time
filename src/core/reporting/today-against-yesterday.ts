import { compareWithYesterday, yesterdayWindow, type DayComparison } from './day-comparison';
import { addDays } from './local-calendar';
import { buildRangeReport, type ReportInput } from './range-report';
import { localDayOf } from './time-zone-days';

export type TodayAgainstYesterdayInput = Omit<ReportInput, 'range'> & {
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
};

export interface TodayAgainstYesterday {
  todayMilliseconds: number;
  comparison: DayComparison;
}

function clipToWindow(intervals: ReportInput['intervals'], window: { start: number; end: number }) {
  return intervals.flatMap((interval) => {
    const startedAt = Math.max(interval.startedAt, window.start);
    const endedAt = Math.min(interval.endedAt, window.end);
    return endedAt > startedAt ? [{ ...interval, startedAt, endedAt }] : [];
  });
}

function totalOfDay(input: Omit<ReportInput, 'range'>, day: string): number {
  return buildRangeReport({ ...input, range: { firstDay: day, lastDay: day } }).totalMilliseconds;
}

/**
 * Today's time so far and how it compares with yesterday up to the same time of day (comparing
 * with the whole of yesterday would read "down" for most of today). Rules, categories and
 * filters resolve exactly as in the range report, so the first summary card agrees with the charts.
 *
 * @example buildTodayAgainstYesterday({ intervals, rules, timeZone: 'UTC', now }).comparison // { direction: 'up', percent: 12 }
 */
export function buildTodayAgainstYesterday(
  input: TodayAgainstYesterdayInput,
): TodayAgainstYesterday {
  const today = localDayOf(input.now, input.timeZone);
  const window = yesterdayWindow(input);
  const todayMilliseconds = totalOfDay(input, today);
  const yesterdayInput = { ...input, intervals: clipToWindow(input.intervals, window) };
  const yesterdayMilliseconds = totalOfDay(yesterdayInput, addDays(today, -1));
  return {
    todayMilliseconds,
    comparison: compareWithYesterday(todayMilliseconds, yesterdayMilliseconds),
  };
}
