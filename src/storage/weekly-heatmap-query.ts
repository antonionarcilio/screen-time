import { addDays } from '@/core/reporting/local-calendar';
import { currentWeekStart } from '@/core/reporting/local-week';
import type { ReportingCategory, ReportingRule } from '@/core/reporting/range-report';
import type { ReportFilters } from '@/core/reporting/report-filters';
import { reportRangeBounds } from '@/core/reporting/report-range';
import { buildWeeklyHeatmap, type WeeklyHeatmap } from '@/core/reporting/weekly-heatmap';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from './database';
import { listIntervalsInRange } from './interval-repository';

export interface WeeklyHeatmapQuery {
  database: ScreenTimeDatabase;
  rules: readonly ReportingRule[];
  categories?: readonly ReportingCategory[];
  /** Site and category narrowing; a day-of-week filter, if present, is ignored. */
  filters?: ReportFilters;
  /** The Sunday that starts the displayed week; defaults to the week containing today. */
  weekStart?: string;
  timeZone: string;
  /** Interval in progress (from session storage); counted up to `nowMilliseconds`. */
  openInterval: OpenInterval | null;
  nowMilliseconds: number;
}

/**
 * Reads the stored intervals that touch one week and builds its heatmap. The interval in progress
 * is always handed over: the core clips it to the week, and one that started in a past week and
 * is still running must still fill that week's remaining hours. Wrap it in Dexie `liveQuery` to
 * get a heatmap that refreshes whenever intervals change.
 *
 * @example const heatmap = await queryWeeklyHeatmap({ database, rules, timeZone, openInterval: null, nowMilliseconds: Date.now() })
 */
export async function queryWeeklyHeatmap(query: WeeklyHeatmapQuery): Promise<WeeklyHeatmap> {
  const { database, timeZone, nowMilliseconds, openInterval, ...reportInputs } = query;
  const weekStart = query.weekStart ?? currentWeekStart(nowMilliseconds, timeZone);
  const { from, to } = reportRangeBounds(
    { firstDay: weekStart, lastDay: addDays(weekStart, 6) },
    timeZone,
  );
  const intervals = await listIntervalsInRange(database, from, to);
  return buildWeeklyHeatmap({
    ...reportInputs,
    intervals,
    openInterval,
    nowMilliseconds,
    weekStart,
    timeZone,
  });
}
