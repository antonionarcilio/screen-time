import { resolveSite, type ReportInput } from './range-report';
import { localDayOf } from './time-zone-days';
import { matchesReportFilters, NO_REPORT_FILTERS } from './report-filters';
import { reportRangeBounds } from './report-range';

const MINUTE = 60_000;
/** A session up to this long is short; it is the edge of the first legend entry ("up to 5 min"). */
export const SHORT_SESSION_MILLISECONDS = 5 * MINUTE;
/** A session longer than this is long; the one in between is medium. */
export const LONG_SESSION_MILLISECONDS = 30 * MINUTE;
const ONE_MINUTE = MINUTE;

export type SessionSummaryInput = Pick<
  ReportInput,
  'intervals' | 'rules' | 'categories' | 'filters' | 'range' | 'timeZone'
>;

export interface SessionGroup {
  count: number;
  totalMilliseconds: number;
  /** 0 for an empty group. */
  averageMilliseconds: number;
}

export interface SessionSummary {
  sessionCount: number;
  totalMilliseconds: number;
  averageMilliseconds: number;
  longestMilliseconds: number;
  underOneMinuteCount: number;
  short: SessionGroup;
  medium: SessionGroup;
  long: SessionGroup;
}

function sessionLengths(input: SessionSummaryInput): number[] {
  const { from, to } = reportRangeBounds(input.range, input.timeZone);
  const filters = input.filters ?? NO_REPORT_FILTERS;
  return input.intervals.flatMap((interval) => {
    const length = Math.min(interval.endedAt, to) - Math.max(interval.startedAt, from);
    if (length <= 0) return [];
    const site = resolveSite(input, interval.hostname);
    const startDay = localDayOf(Math.max(interval.startedAt, from), input.timeZone);
    return matchesReportFilters(filters, site, startDay) ? [length] : [];
  });
}

function groupOf(lengths: readonly number[]): SessionGroup {
  const totalMilliseconds = lengths.reduce((sum, length) => sum + length, 0);
  return {
    count: lengths.length,
    totalMilliseconds,
    averageMilliseconds: lengths.length === 0 ? 0 : totalMilliseconds / lengths.length,
  };
}

/**
 * The sessions of a range, the way the Sessions card tells them: how many, how long, and how
 * they split into short (up to 5 min), medium (5 to 30 min) and long (over 30 min). A session is
 * one stored Interval (see GLOSSARY.md), cut to the range; the site, category and weekday
 * filters apply as in every report. Null when the range has none.
 *
 * @example summarizeSessions({ intervals, rules, range, timeZone: 'UTC' })?.long.count // 4
 */
export function summarizeSessions(input: SessionSummaryInput): SessionSummary | null {
  const lengths = sessionLengths(input);
  if (lengths.length === 0) return null;
  const everything = groupOf(lengths);
  return {
    sessionCount: everything.count,
    totalMilliseconds: everything.totalMilliseconds,
    averageMilliseconds: everything.averageMilliseconds,
    longestMilliseconds: Math.max(...lengths),
    underOneMinuteCount: lengths.filter((length) => length < ONE_MINUTE).length,
    short: groupOf(lengths.filter((length) => length <= SHORT_SESSION_MILLISECONDS)),
    medium: groupOf(
      lengths.filter(
        (length) => length > SHORT_SESSION_MILLISECONDS && length <= LONG_SESSION_MILLISECONDS,
      ),
    ),
    long: groupOf(lengths.filter((length) => length > LONG_SESSION_MILLISECONDS)),
  };
}
