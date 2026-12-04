import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { previousPeriod, trailingWeeks } from '@/core/ai-prompt/prompt-periods';
import type { RangeReport } from '@/core/reporting/range-report';
import { queryRangeReport } from '@/storage/range-report-query';
import { toQuery as toRangeReportQuery, type RangeReportInputs } from './use-range-report';

export const WEEKS_OF_HISTORY = 4;

export interface ComparisonReports {
  /** The range the reports answer, so a slow answer for an old range is never shown for a new one. */
  rangeKey: string;
  previousReport: RangeReport;
  /** Up to four consecutive weeks, oldest first; the last one is the week that ends on the range's last day. */
  weeklyReports: RangeReport[];
}

export function rangeKeyOf(range: RangeReportInputs['range']): string {
  return `${range.firstDay}..${range.lastDay}`;
}

async function queryComparisonReports(inputs: RangeReportInputs): Promise<ComparisonReports> {
  const queryFor = (range: RangeReportInputs['range']) =>
    queryRangeReport(toRangeReportQuery({ ...inputs, range }));
  const [previousReport, ...weeklyReports] = await Promise.all([
    queryFor(previousPeriod(inputs.range)),
    ...trailingWeeks(inputs.range.lastDay, WEEKS_OF_HISTORY).map(queryFor),
  ]);
  if (previousReport === undefined) {
    throw new Error(
      'Missing previous report: expected the query for the previous period to answer',
    );
  }
  return { rangeKey: rangeKeyOf(inputs.range), previousReport, weeklyReports };
}

/**
 * The reports the comparisons read, all under the tab's filters: the complete period right before
 * the range and the last four weeks (the weekly comparison card, the summary deltas and the AI
 * prompt share them). Null while they load or fail, and for a range other than the one asked.
 *
 * @example const comparison = useComparisonReports(inputs)
 */
export function useComparisonReports(inputs: RangeReportInputs): ComparisonReports | null {
  const { database, rules, categories, filters, timeZone, clock } = inputs;
  const { firstDay, lastDay } = inputs.range;
  const [comparison, setComparison] = useState<ComparisonReports | null>(null);
  useEffect(() => {
    const range = { firstDay, lastDay };
    const subscription = liveQuery(() =>
      queryComparisonReports({ database, rules, categories, filters, range, timeZone, clock }),
    ).subscribe({ next: setComparison, error: () => setComparison(null) });
    return () => subscription.unsubscribe();
  }, [database, rules, categories, filters, firstDay, lastDay, timeZone, clock]);
  if (comparison === null || comparison.rangeKey !== rangeKeyOf(inputs.range)) return null;
  return comparison;
}
