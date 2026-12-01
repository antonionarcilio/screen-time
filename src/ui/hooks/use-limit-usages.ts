import { useMemo } from 'react';
import { limitDayBounds, usageTodayForLimit } from '@/core/limits/limit-usage';
import type { Category } from '@/schemas/category';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { StoredInterval } from '@/schemas/interval';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from '@/storage/database';
import { useCategories, type CategoriesState } from './use-categories';
import { useClockTick } from './use-clock-tick';
import { useDayIntervals, type DayIntervalsState } from './use-day-intervals';
import { useLimits, type LimitsState } from './use-limits';
import { useMonitoringRules, type MonitoringRulesState } from './use-monitoring-rules';
import { useOpenInterval, type OpenIntervalState } from './use-open-interval';

export type LimitUsagesState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | {
      status: 'ready';
      limits: Limit[];
      rules: MonitoringRule[];
      categories: Category[];
      /** Milliseconds used today per limit id, including the interval in progress. */
      usageByLimitId: ReadonlyMap<string, number>;
    };

interface Sources {
  limits: LimitsState;
  rules: MonitoringRulesState;
  categories: CategoriesState;
  intervals: DayIntervalsState;
  open: OpenIntervalState;
}

interface ReadySources {
  limits: Limit[];
  rules: MonitoringRule[];
  categories: Category[];
  intervals: StoredInterval[];
  openInterval: OpenInterval | null;
}

function readSources(sources: Sources): ReadySources | LimitUsagesState {
  const states = Object.values(sources);
  const failed = states.find((state) => state.status === 'failed');
  if (failed) return { status: 'failed', detail: failed.detail };
  if (sources.limits.status !== 'ready' || sources.rules.status !== 'ready') {
    return { status: 'loading' };
  }
  if (sources.categories.status !== 'ready' || sources.intervals.status !== 'ready') {
    return { status: 'loading' };
  }
  if (sources.open.status !== 'ready') return { status: 'loading' };
  return {
    limits: sources.limits.limits,
    rules: sources.rules.rules,
    categories: sources.categories.categories,
    intervals: sources.intervals.intervals,
    openInterval: sources.open.openInterval,
  };
}

function computeUsages(ready: ReadySources, now: number, timeZone: string) {
  const categoryIds = ready.categories.map((category) => category.id);
  return new Map(
    ready.limits.map((limit) => {
      const input = { ...ready, limit, categoryIds, now, timeZone };
      return [limit.id, usageTodayForLimit(input)] as const;
    }),
  );
}

function combineStates(sources: Sources, now: number, timeZone: string): LimitUsagesState {
  const ready = readSources(sources);
  if ('status' in ready) return ready;
  const { limits, rules, categories } = ready;
  return {
    status: 'ready',
    limits,
    rules,
    categories,
    usageByLimitId: computeUsages(ready, now, timeZone),
  };
}

/**
 * Every limit with today's usage, live: stored intervals (Dexie live query), the interval in
 * progress (session storage), the rules, categories and limits (local storage) are combined at
 * query time with the current clock reading. `readNow` and `timeZone` are injectable for tests.
 *
 * @example const state = useLimitUsages(database, Date.now, 'America/Sao_Paulo')
 */
export function useLimitUsages(
  database: ScreenTimeDatabase,
  readNow: () => number,
  timeZone: string,
): LimitUsagesState {
  const now = useClockTick(readNow);
  const bounds = limitDayBounds(now, timeZone);
  const intervals = useDayIntervals(database, bounds.start, bounds.end);
  const limits = useLimits();
  const rules = useMonitoringRules();
  const open = useOpenInterval();
  const categories = useCategories();
  return useMemo(
    () => combineStates({ limits, rules, categories, intervals, open }, now, timeZone),
    [limits, rules, categories, intervals, open, now, timeZone],
  );
}
