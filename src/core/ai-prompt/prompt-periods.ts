import { addDays, listDays, type LocalDayKey } from '../reporting/local-calendar';
import type { ReportRange } from '../reporting/report-range';
import type { PromptPeriodKind } from './prompt-options';

const DAYS_PER_WEEK = 7;

/**
 * "week" for a range of exactly seven days, "period" for anything else; it picks the wording of
 * the instruction block.
 *
 * @example periodKindOf({ firstDay: '2026-03-02', lastDay: '2026-03-08' }) // 'week'
 */
export function periodKindOf(range: ReportRange): PromptPeriodKind {
  return listDays(range.firstDay, range.lastDay).length === DAYS_PER_WEEK ? 'week' : 'period';
}

/**
 * The complete range of the same length that ends the day before `range` starts (the spec never
 * compares against a partial period).
 *
 * @example previousPeriod({ firstDay: '2026-03-02', lastDay: '2026-03-08' }) // 2026-02-23 to 2026-03-01
 */
export function previousPeriod(range: ReportRange): ReportRange {
  const dayCount = listDays(range.firstDay, range.lastDay).length;
  return {
    firstDay: addDays(range.firstDay, -dayCount),
    lastDay: addDays(range.firstDay, -1),
  };
}

/**
 * `count` consecutive seven-day weeks, the last one ending on `lastDay`, oldest first: the weekly
 * reports of the history block.
 *
 * @example trailingWeeks('2026-03-08', 2) // [2026-02-23 to 03-01, 2026-03-02 to 03-08]
 */
export function trailingWeeks(lastDay: LocalDayKey, count: number): ReportRange[] {
  return Array.from({ length: count }, (_, index) => {
    const weeksBack = count - 1 - index;
    const weekLastDay = addDays(lastDay, -DAYS_PER_WEEK * weeksBack);
    return { firstDay: addDays(weekLastDay, -(DAYS_PER_WEEK - 1)), lastDay: weekLastDay };
  });
}
