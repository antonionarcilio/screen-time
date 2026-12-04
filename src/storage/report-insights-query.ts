import { summarizeLimitAdherence, type LimitAdherence } from '@/core/limits/limit-adherence';
import { addDays } from '@/core/reporting/local-calendar';
import { closeOpenIntervalAt } from '@/core/reporting/open-interval-span';
import type { ReportingCategory } from '@/core/reporting/range-report';
import { reportRangeBounds, type ReportRange } from '@/core/reporting/report-range';
import { listDays, type LocalDayKey } from '@/core/reporting/local-calendar';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { summarizeSessions, type SessionSummary } from '@/core/reporting/session-summary';
import {
  buildTodayAgainstYesterday,
  type TodayAgainstYesterday,
} from '@/core/reporting/today-against-yesterday';
import { yesterdayWindow } from '@/core/reporting/day-comparison';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ReportFilters } from '@/core/reporting/report-filters';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from './database';
import { listIntervalsInRange } from './interval-repository';
import { listOverridesSince } from './limit-override-repository';

/** The days the adherence table judges: the week that ends on the range's last day. */
export const ADHERENCE_WINDOW_DAYS = 7;

interface InsightsQuery {
  database: ScreenTimeDatabase;
  rules: readonly MonitoringRule[];
  categories: readonly ReportingCategory[];
  filters: ReportFilters;
  timeZone: string;
  /** Interval in progress (from session storage); counted up to `nowMilliseconds`. */
  openInterval: OpenInterval | null;
  nowMilliseconds: number;
}

export type SessionSummaryQuery = InsightsQuery & { range: ReportRange };

export type TodayAgainstYesterdayQuery = InsightsQuery;

export type LimitAdherenceQuery = Omit<InsightsQuery, 'filters'> & {
  limits: readonly Limit[];
  lastDay: LocalDayKey;
};

async function listClosedIntervals(
  query: Pick<InsightsQuery, 'database' | 'openInterval' | 'nowMilliseconds'>,
  from: number,
  to: number,
) {
  const stored = await listIntervalsInRange(query.database, from, to);
  const inProgress = closeOpenIntervalAt(query.openInterval, query.nowMilliseconds);
  return inProgress === null ? stored : [...stored, inProgress];
}

/**
 * The sessions of a range (stored intervals plus the one in progress), under the report filters.
 * Wrap it in Dexie `liveQuery` to refresh when intervals change.
 *
 * @example const summary = await querySessionSummary({ database, rules, categories, filters, range, timeZone, openInterval: null, nowMilliseconds })
 */
export async function querySessionSummary(
  query: SessionSummaryQuery,
): Promise<SessionSummary | null> {
  const { from, to } = reportRangeBounds(query.range, query.timeZone);
  const intervals = await listClosedIntervals(query, from, to);
  return summarizeSessions({ ...query, intervals });
}

/**
 * Today's time against yesterday up to the same time of day, under the report filters. Reads only
 * the two days it needs.
 *
 * @example const { todayMilliseconds, comparison } = await queryTodayAgainstYesterday(query)
 */
export async function queryTodayAgainstYesterday(
  query: TodayAgainstYesterdayQuery,
): Promise<TodayAgainstYesterday> {
  const { start } = yesterdayWindow({ now: query.nowMilliseconds, timeZone: query.timeZone });
  const intervals = await listClosedIntervals(query, start, query.nowMilliseconds);
  return buildTodayAgainstYesterday({ ...query, intervals, now: query.nowMilliseconds });
}

/**
 * How the enabled limits held up over the week that ends on `lastDay`, with the extra minutes
 * taken in it. Wrap it in Dexie `liveQuery` to refresh when intervals change.
 *
 * @example const adherence = await queryLimitAdherence({ database, rules, categories, limits, lastDay, timeZone, openInterval: null, nowMilliseconds })
 */
export async function queryLimitAdherence(query: LimitAdherenceQuery): Promise<LimitAdherence> {
  const firstDay = addDays(query.lastDay, -(ADHERENCE_WINDOW_DAYS - 1));
  const { from, to } = reportRangeBounds({ firstDay, lastDay: query.lastDay }, query.timeZone);
  const intervals = await listClosedIntervals(query, from, to);
  const today = localDayOf(query.nowMilliseconds, query.timeZone);
  const overrides = await listOverridesSince(firstDay, today);
  return summarizeLimitAdherence({
    limits: query.limits,
    rules: query.rules,
    categories: query.categories,
    intervals,
    overrides,
    days: listDays(firstDay, query.lastDay),
    timeZone: query.timeZone,
  });
}
