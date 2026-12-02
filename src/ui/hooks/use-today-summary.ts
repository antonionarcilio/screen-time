import { useMemo } from 'react';
import { localDayBounds, summarizeToday, type TodaySummary } from '@/core/reporting/today-summary';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { useClockTick } from './use-clock-tick';
import { useDayIntervals, type DayIntervalsState } from './use-day-intervals';
import { useMonitoringRules, type MonitoringRulesState } from './use-monitoring-rules';
import { useOpenInterval, type OpenIntervalState } from './use-open-interval';

const TOP_SITE_LIMIT = 5;
// The popup shows seconds, so it ticks every second (the default tick is 5 s).
const POPUP_TICK_MILLISECONDS = 1_000;

export type TodaySummaryState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; summary: TodaySummary; rules: MonitoringRule[] };

function combineStates(
  states: { intervals: DayIntervalsState; rules: MonitoringRulesState; open: OpenIntervalState },
  now: number,
): TodaySummaryState {
  const { intervals, rules, open } = states;
  const failed = [intervals, rules, open].find((state) => state.status === 'failed');
  if (failed) return { status: 'failed', detail: failed.detail };
  if (intervals.status !== 'ready' || rules.status !== 'ready' || open.status !== 'ready') {
    return { status: 'loading' };
  }
  const summary = summarizeToday({
    intervals: intervals.intervals,
    openInterval: open.openInterval,
    rules: rules.rules,
    now,
    topSiteLimit: TOP_SITE_LIMIT,
  });
  return { status: 'ready', summary, rules: rules.rules };
}

/**
 * Today's total and top sites, live: stored intervals (Dexie live query), the interval in progress
 * (session storage) and the rules (local storage) are combined at query time with the current
 * clock reading. `readNow` is injectable so tests control the clock.
 *
 * @example const state = useTodaySummary(database, Date.now)
 */
export function useTodaySummary(
  database: ScreenTimeDatabase,
  readNow: () => number,
): TodaySummaryState {
  const now = useClockTick(readNow, POPUP_TICK_MILLISECONDS);
  const bounds = localDayBounds(now);
  const intervals = useDayIntervals(database, bounds.start, bounds.end);
  const rules = useMonitoringRules();
  const open = useOpenInterval();
  return useMemo(
    () => combineStates({ intervals, rules, open }, now),
    [intervals, rules, open, now],
  );
}
