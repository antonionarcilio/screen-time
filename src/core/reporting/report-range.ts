import { addDays, firstDayOfMonth, parseLocalDayKey, type LocalDayKey } from './local-calendar';
import { localDayOf, startOfLocalDay } from './time-zone-days';

export type ReportRangePreset = 'today' | 'yesterday' | 'last7Days' | 'last30Days' | 'thisMonth';

export type ReportRangeSelection =
  { kind: ReportRangePreset } | { kind: 'custom'; firstDay: LocalDayKey; lastDay: LocalDayKey };

/** Inclusive span of local days a report covers. */
export interface ReportRange {
  firstDay: LocalDayKey;
  lastDay: LocalDayKey;
}

function resolvePreset(preset: ReportRangePreset, today: LocalDayKey): ReportRange {
  switch (preset) {
    case 'today':
      return { firstDay: today, lastDay: today };
    case 'yesterday':
      return { firstDay: addDays(today, -1), lastDay: addDays(today, -1) };
    case 'last7Days':
      return { firstDay: addDays(today, -6), lastDay: today };
    case 'last30Days':
      return { firstDay: addDays(today, -29), lastDay: today };
    case 'thisMonth':
      return { firstDay: firstDayOfMonth(today), lastDay: today };
  }
}

/**
 * Checks a custom range and returns it. Both days must be real calendar days with the first not
 * after the last.
 *
 * @example validateReportRange({ firstDay: '2026-03-01', lastDay: '2026-03-07' })
 */
export function validateReportRange(range: ReportRange): ReportRange {
  parseLocalDayKey(range.firstDay);
  parseLocalDayKey(range.lastDay);
  if (range.firstDay > range.lastDay) {
    throw new Error(
      `Invalid report range: got ${range.firstDay} to ${range.lastDay}, expected the first day on or before the last day`,
    );
  }
  return range;
}

/**
 * Turns the user's choice into concrete local days. "Today" is derived from the passed instant
 * and time zone so the core never reads the clock.
 *
 * @example resolveReportRange({ kind: 'last7Days' }, Date.now(), 'America/Sao_Paulo')
 */
export function resolveReportRange(
  selection: ReportRangeSelection,
  nowMilliseconds: number,
  timeZone: string,
): ReportRange {
  if (selection.kind === 'custom') return validateReportRange(selection);
  return resolvePreset(selection.kind, localDayOf(nowMilliseconds, timeZone));
}

/**
 * The UTC window `[from, to)` that holds every instant of the range's local days, for querying
 * stored intervals. `to` is the start of the day after the last day.
 *
 * @example const { from, to } = reportRangeBounds(range, 'Europe/Lisbon')
 */
export function reportRangeBounds(
  range: ReportRange,
  timeZone: string,
): { from: number; to: number } {
  return {
    from: startOfLocalDay(range.firstDay, timeZone),
    to: startOfLocalDay(addDays(range.lastDay, 1), timeZone),
  };
}
