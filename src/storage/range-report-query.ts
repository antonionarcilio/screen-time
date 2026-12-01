import { closeOpenIntervalAt } from '@/core/reporting/open-interval-span';
import {
  buildRangeReport,
  type RangeReport,
  type ReportingCategory,
  type ReportingRule,
} from '@/core/reporting/range-report';
import type { ReportFilters } from '@/core/reporting/report-filters';
import { reportRangeBounds, type ReportRange } from '@/core/reporting/report-range';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from './database';
import { listIntervalsInRange } from './interval-repository';

export interface RangeReportQuery {
  database: ScreenTimeDatabase;
  rules: readonly ReportingRule[];
  categories?: readonly ReportingCategory[];
  /** Site, category and weekday narrowing, applied to every total in the report. */
  filters?: ReportFilters;
  range: ReportRange;
  timeZone: string;
  /** Interval in progress (from session storage); counted up to `nowMilliseconds`. */
  openInterval: OpenInterval | null;
  nowMilliseconds: number;
}

/**
 * Reads the stored intervals of a range and builds its report. Wrap it in Dexie `liveQuery` to
 * get a report that refreshes whenever intervals change.
 *
 * @example const report = await queryRangeReport({ database, rules, range, timeZone, openInterval: null, nowMilliseconds: Date.now() })
 */
export async function queryRangeReport(query: RangeReportQuery): Promise<RangeReport> {
  const { database, rules, categories, filters, range, timeZone, openInterval, nowMilliseconds } =
    query;
  const { from, to } = reportRangeBounds(range, timeZone);
  const stored = await listIntervalsInRange(database, from, to);
  const inProgress = closeOpenIntervalAt(openInterval, nowMilliseconds);
  const intervals = inProgress === null ? stored : [...stored, inProgress];
  return buildRangeReport({ intervals, rules, categories, filters, range, timeZone });
}
