import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { RangeReport, ReportingCategory } from '@/core/reporting/range-report';
import type { ReportFilters } from '@/core/reporting/report-filters';
import type { ReportRange } from '@/core/reporting/report-range';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { queryRangeReport, type RangeReportQuery } from '@/storage/range-report-query';
import type { OpenIntervalClock } from './use-open-interval-clock';

export type RangeReportState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; report: RangeReport };

export interface RangeReportInputs {
  database: ScreenTimeDatabase;
  rules: readonly MonitoringRule[];
  categories: readonly ReportingCategory[];
  filters: ReportFilters;
  range: ReportRange;
  timeZone: string;
  clock: OpenIntervalClock;
}

export function toQuery(inputs: RangeReportInputs): RangeReportQuery {
  const { database, rules, categories, filters, range, timeZone, clock } = inputs;
  return { database, rules, categories, filters, range, timeZone, ...clock };
}

/**
 * Live report for a range: Dexie `liveQuery` re-runs the query whenever stored intervals change,
 * and a change of rules, filters, range or in-progress interval resubscribes with the new inputs.
 *
 * @example const state = useRangeReport({ database, rules, categories, filters, range, timeZone, clock })
 */
export function useRangeReport(inputs: RangeReportInputs): RangeReportState {
  const { database, rules, categories, filters, timeZone, clock } = inputs;
  const { firstDay, lastDay } = inputs.range;
  const [state, setState] = useState<RangeReportState>({ status: 'loading' });
  useEffect(() => {
    const range = { firstDay, lastDay };
    const query = toQuery({ database, rules, categories, filters, range, timeZone, clock });
    const subscription = liveQuery(() => queryRangeReport(query)).subscribe({
      next: (report) => setState({ status: 'ready', report }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [database, rules, categories, filters, firstDay, lastDay, timeZone, clock]);
  return state;
}
