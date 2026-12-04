import { summarizeOutsideList, type OutsideListSummary } from '@/core/observation/discover-summary';
import { resolveObservedDayRange, type ObservedPeriod } from '@/core/observation/observed-period';
import { sumObservedMilliseconds } from '@/core/observation/observed-totals';
import { buildSiteVariation, type SiteVariation } from '@/core/observation/observed-variation';
import { weeklyTotalsByHostname } from '@/core/observation/observed-weekly-totals';
import {
  listComparableWeekWindows,
  previousObservedDayRange,
  spanOfWindows,
} from '@/core/observation/observed-weeks';
import type { ScreenTimeDatabase } from './database';
import { totalMonitoredMilliseconds } from './monitored-period-total';
import { listObservedTotals, totalObservedMilliseconds } from './observed-bucket-repository';

/** Weeks drawn in the sparkline of the Variacao column, the current one included. */
const SPARKLINE_WEEKS = 4;

export interface DiscoverSite {
  hostname: string;
  milliseconds: number;
  variation: SiteVariation;
}

export interface DiscoverView {
  sites: DiscoverSite[];
  summary: OutsideListSummary;
}

export interface DiscoverQuery {
  database: ScreenTimeDatabase;
  period: ObservedPeriod;
  nowMilliseconds: number;
  timeZone: string;
}

async function readSites(query: DiscoverQuery): Promise<DiscoverSite[]> {
  const { database, period, nowMilliseconds, timeZone } = query;
  const range = resolveObservedDayRange(period, nowMilliseconds, timeZone);
  const windows = listComparableWeekWindows(nowMilliseconds, timeZone, SPARKLINE_WEEKS);
  const span = spanOfWindows(windows);
  const [totals, buckets] = await Promise.all([
    listObservedTotals(database, range),
    database.observedBuckets
      .where('day')
      .between(span.firstDay, span.lastDay, true, true)
      .toArray(),
  ]);
  const weekly = weeklyTotalsByHostname(buckets, windows);
  return totals.map(({ hostname, milliseconds }) => ({
    hostname,
    milliseconds,
    variation: buildSiteVariation(weekly.get(hostname) ?? windows.map(() => 0)),
  }));
}

async function readSummary(query: DiscoverQuery, outsideMilliseconds: number) {
  const { database, period, nowMilliseconds, timeZone } = query;
  const range = resolveObservedDayRange(period, nowMilliseconds, timeZone);
  const previousRange = previousObservedDayRange(period, nowMilliseconds, timeZone);
  const [monitoredMilliseconds, previousOutsideMilliseconds] = await Promise.all([
    totalMonitoredMilliseconds(database, range, timeZone),
    previousRange && totalObservedMilliseconds(database, previousRange),
  ]);
  return summarizeOutsideList({
    outsideMilliseconds,
    monitoredMilliseconds,
    previousOutsideMilliseconds,
  });
}

/**
 * Everything the Discover tab shows for a period: the observed sites (largest first) with their
 * weekly sparkline and change badge, and the three figures above the table. Wrap it in Dexie
 * `liveQuery` to refresh as buckets change. Totals only, never when or which address.
 *
 * @example const view = await queryDiscover({ database, period: 'thisWeek', nowMilliseconds: Date.now(), timeZone: 'UTC' })
 */
export async function queryDiscover(query: DiscoverQuery): Promise<DiscoverView> {
  const sites = await readSites(query);
  const outsideMilliseconds = sumObservedMilliseconds(sites);
  return { sites, summary: await readSummary(query, outsideMilliseconds) };
}
