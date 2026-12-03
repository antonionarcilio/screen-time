import { useMemo } from 'react';
import {
  describeActiveSite,
  type ActiveSiteDescription,
  type ActiveSiteInput,
} from '@/core/active-site/describe-active-site';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { ScreenTimeDatabase } from '@/storage/database';
import { useActiveTabHostname, type ActiveTabHostnameState } from './use-active-tab-hostname';
import { useCategories, type CategoriesState } from './use-categories';
import { useClockTick } from './use-clock-tick';
import { useDayIntervals, type DayIntervalsState } from './use-day-intervals';
import { useLimitOverrides, type LimitOverridesState } from './use-limit-overrides';
import { useLimits, type LimitsState } from './use-limits';
import { useMonitoringRules, type MonitoringRulesState } from './use-monitoring-rules';
import { useOpenInterval, type OpenIntervalState } from './use-open-interval';

// The popup shows seconds, so it ticks every second (the default tick is 5 s).
const POPUP_TICK_MILLISECONDS = 1_000;

export type ActiveSiteState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  /** `site` is null when the focused tab is not an http(s) page, so there is nothing to describe. */
  | { status: 'ready'; site: ActiveSiteDescription | null };

interface Sources {
  tab: ActiveTabHostnameState;
  rules: MonitoringRulesState;
  categories: CategoriesState;
  limits: LimitsState;
  overrides: LimitOverridesState;
  intervals: DayIntervalsState;
  open: OpenIntervalState;
}

type ReadySources = Omit<ActiveSiteInput, 'hostname' | 'now' | 'timeZone'> & {
  hostname: string | null;
};

function readSources(sources: Sources): ReadySources | ActiveSiteState {
  const failed = Object.values(sources).find((state) => state.status === 'failed');
  if (failed) return { status: 'failed', detail: failed.detail };
  const { tab, rules, categories, limits, overrides, intervals, open } = sources;
  if (tab.status !== 'ready' || rules.status !== 'ready' || categories.status !== 'ready') {
    return { status: 'loading' };
  }
  if (limits.status !== 'ready' || overrides.status !== 'ready') return { status: 'loading' };
  if (intervals.status !== 'ready' || open.status !== 'ready') return { status: 'loading' };
  return {
    hostname: tab.hostname,
    rules: rules.rules,
    categories: categories.categories,
    limits: limits.limits,
    overrides: overrides.overrides,
    intervals: intervals.intervals,
    openInterval: open.openInterval,
  };
}

function combineSources(sources: Sources, now: number, timeZone: string): ActiveSiteState {
  const ready = readSources(sources);
  if ('status' in ready) return ready;
  const { hostname, ...stored } = ready;
  if (hostname === null) return { status: 'ready', site: null };
  return { status: 'ready', site: describeActiveSite({ hostname, ...stored, now, timeZone }) };
}

/**
 * What the popup's Active site card shows, live: the hostname of the focused tab, then the rules,
 * categories, limits and overrides (local storage), the day's intervals (Dexie live query) and the
 * interval in progress (session storage), combined at query time with the clock reading.
 * `readNow` is injectable so tests control the clock; `timeZone` defaults to the machine's.
 *
 * @example const state = useActiveSite(database, Date.now)
 */
export function useActiveSite(
  database: ScreenTimeDatabase,
  readNow: () => number,
  timeZone: string = readLocalTimeZone(),
): ActiveSiteState {
  const now = useClockTick(readNow, POPUP_TICK_MILLISECONDS);
  const bounds = limitDayBounds(now, timeZone);
  const tab = useActiveTabHostname();
  const rules = useMonitoringRules();
  const categories = useCategories();
  const limits = useLimits();
  const overrides = useLimitOverrides(localDayOf(now, timeZone));
  const intervals = useDayIntervals(database, bounds.start, bounds.end);
  const open = useOpenInterval();
  return useMemo(
    () =>
      combineSources({ tab, rules, categories, limits, overrides, intervals, open }, now, timeZone),
    [tab, rules, categories, limits, overrides, intervals, open, now, timeZone],
  );
}
