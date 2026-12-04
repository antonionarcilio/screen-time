import type { ObservedDayRange } from '@/core/observation/observed-period';
import { buildRangeReport } from '@/core/reporting/range-report';
import { reportRangeBounds } from '@/core/reporting/report-range';
import type { ScreenTimeDatabase } from './database';
import { listIntervalsInRange } from './interval-repository';

/**
 * Time recorded on monitored sites over local days (inclusive), clipped at midnight like the
 * reports, or over everything stored when there is no range. It is the denominator of the share of
 * time spent outside the list. The interval in progress is not included (the observed total lags
 * the same way), a small accepted gap.
 *
 * @example const monitored = await totalMonitoredMilliseconds(database, { firstDay: '2026-03-08', lastDay: '2026-03-11' }, 'UTC')
 */
export async function totalMonitoredMilliseconds(
  database: ScreenTimeDatabase,
  range: ObservedDayRange | undefined,
  timeZone: string,
): Promise<number> {
  if (range === undefined) {
    const everything = await listIntervalsInRange(database, 0, Number.MAX_SAFE_INTEGER);
    return everything.reduce((sum, { startedAt, endedAt }) => sum + (endedAt - startedAt), 0);
  }
  const { from, to } = reportRangeBounds(range, timeZone);
  const intervals = await listIntervalsInRange(database, from, to);
  return buildRangeReport({ intervals, rules: [], range, timeZone }).totalMilliseconds;
}
