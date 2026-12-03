import { useMemo } from 'react';
import { listLimitsOfTheDay } from '@/core/active-site/limits-of-the-day';
import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { addDays } from '@/core/reporting/local-calendar';
import { localDayOf, startOfLocalDay } from '@/core/reporting/time-zone-days';
import { buildTodayOverview, type TodayOverview } from '@/core/reporting/today-overview';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { useCategories, type CategoriesState } from './use-categories';
import { useClockTick } from './use-clock-tick';
import { useDayIntervals, type DayIntervalsState } from './use-day-intervals';
import { useLimitOverrides, type LimitOverridesState } from './use-limit-overrides';
import { useLimits, type LimitsState } from './use-limits';
import { useMonitoringRules, type MonitoringRulesState } from './use-monitoring-rules';
import { useOpenInterval, type OpenIntervalState } from './use-open-interval';

const POPUP_TICK_MILLISECONDS = 1_000;
const TOP_SITE_LIMIT = 3;

export type PopupDayState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | {
      status: 'ready';
      rules: MonitoringRule[];
      overview: TodayOverview;
      limitsOfTheDay: ActiveSiteLimit[];
    };

interface Sources {
  rules: MonitoringRulesState;
  categories: CategoriesState;
  limits: LimitsState;
  overrides: LimitOverridesState;
  intervals: DayIntervalsState;
  open: OpenIntervalState;
}

type Ready<State> = Extract<State, { status: 'ready' }>;

interface ReadySources {
  rules: Ready<MonitoringRulesState>;
  categories: Ready<CategoriesState>;
  limits: Ready<LimitsState>;
  overrides: Ready<LimitOverridesState>;
  intervals: Ready<DayIntervalsState>;
  open: Ready<OpenIntervalState>;
}

function allReady(sources: Sources): sources is ReadySources {
  return Object.values(sources).every((state) => state.status === 'ready');
}

function sharedInput(sources: ReadySources, now: number, timeZone: string) {
  const { rules, intervals, open } = sources;
  return {
    rules: rules.rules,
    intervals: intervals.intervals,
    openInterval: open.openInterval,
    now,
    timeZone,
  };
}

function buildReadyState(sources: ReadySources, now: number, timeZone: string): PopupDayState {
  const { rules, categories, limits, overrides } = sources;
  const common = sharedInput(sources, now, timeZone);
  return {
    status: 'ready',
    rules: rules.rules,
    overview: buildTodayOverview({ ...common, topSiteLimit: TOP_SITE_LIMIT }),
    limitsOfTheDay: listLimitsOfTheDay({
      ...common,
      categories: categories.categories,
      limits: limits.limits,
      overrides: overrides.overrides,
    }),
  };
}

function combineSources(sources: Sources, now: number, timeZone: string): PopupDayState {
  const failed = Object.values(sources).find((state) => state.status === 'failed');
  if (failed) return { status: 'failed', detail: failed.detail };
  if (!allReady(sources)) return { status: 'loading' };
  return buildReadyState(sources, now, timeZone);
}

/**
 * What the popup's Today and Limits tabs show, live: yesterday's and today's intervals (Dexie live
 * query, so the comparison with yesterday needs no second query), the interval in progress, the
 * rules, categories, limits and overrides, combined at query time with the clock reading.
 *
 * @example const state = usePopupDay(database, Date.now, 'America/Sao_Paulo')
 */
export function usePopupDay(
  database: ScreenTimeDatabase,
  readNow: () => number,
  timeZone: string,
): PopupDayState {
  const now = useClockTick(readNow, POPUP_TICK_MILLISECONDS);
  const today = localDayOf(now, timeZone);
  const from = startOfLocalDay(addDays(today, -1), timeZone);
  const rules = useMonitoringRules();
  const categories = useCategories();
  const limits = useLimits();
  const overrides = useLimitOverrides(today);
  const intervals = useDayIntervals(database, from, limitDayBounds(now, timeZone).end);
  const open = useOpenInterval();
  return useMemo(
    () => combineSources({ rules, categories, limits, overrides, intervals, open }, now, timeZone),
    [rules, categories, limits, overrides, intervals, open, now, timeZone],
  );
}
