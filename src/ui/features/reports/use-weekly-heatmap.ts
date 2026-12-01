import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { LocalDayKey } from '@/core/reporting/local-calendar';
import type { ReportingCategory } from '@/core/reporting/range-report';
import type { ReportFilters } from '@/core/reporting/report-filters';
import type { WeeklyHeatmap } from '@/core/reporting/weekly-heatmap';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { queryWeeklyHeatmap } from '@/storage/weekly-heatmap-query';
import type { OpenIntervalClock } from './use-open-interval-clock';

export type WeeklyHeatmapState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; heatmap: WeeklyHeatmap };

interface WeeklyHeatmapInputs {
  database: ScreenTimeDatabase;
  rules: readonly MonitoringRule[];
  categories: readonly ReportingCategory[];
  filters: ReportFilters;
  /** The Sunday that starts the displayed week; omitted means the week containing today. */
  weekStart?: LocalDayKey;
  timeZone: string;
  clock: OpenIntervalClock;
}

/**
 * Live heatmap of one week: Dexie `liveQuery` re-runs the query whenever stored intervals change,
 * and a change of rules, site or category filter, week or in-progress interval resubscribes. The
 * day-of-week filter is deliberately not a dependency, so toggling it never reloads the heatmap.
 * The week is a parameter so a week selector only has to supply `weekStart`.
 *
 * @example const state = useWeeklyHeatmap({ database, rules, categories, filters, timeZone, clock })
 */
export function useWeeklyHeatmap(inputs: WeeklyHeatmapInputs): WeeklyHeatmapState {
  const { database, rules, categories, weekStart, timeZone, clock } = inputs;
  const { siteKeys, categoryIds } = inputs.filters;
  const [state, setState] = useState<WeeklyHeatmapState>({ status: 'loading' });
  useEffect(() => {
    const filters = { siteKeys, categoryIds, weekdays: [] };
    const query = { database, rules, categories, filters, weekStart, timeZone, ...clock };
    const subscription = liveQuery(() => queryWeeklyHeatmap(query)).subscribe({
      next: (heatmap) => setState({ status: 'ready', heatmap }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [database, rules, categories, siteKeys, categoryIds, weekStart, timeZone, clock]);
  return state;
}
