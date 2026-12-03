import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { PromptDataset } from '@/core/ai-prompt/prompt-dataset';
import { previousPeriod, trailingWeeks } from '@/core/ai-prompt/prompt-periods';
import type { RangeReport } from '@/core/reporting/range-report';
import { queryRangeReport } from '@/storage/range-report-query';
import { toQuery as toRangeReportQuery, type RangeReportInputs } from './use-range-report';

const WEEKS_OF_HISTORY = 4;

interface ComparisonReports {
  /** The range the reports answer, so a slow answer for an old range is never shown for a new one. */
  rangeKey: string;
  previousReport: RangeReport;
  weeklyReports: RangeReport[];
}

function rangeKeyOf(range: RangeReportInputs['range']): string {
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

function useComparisonReports(inputs: RangeReportInputs): ComparisonReports | null {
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
  return comparison;
}

/**
 * Everything the prompt builder reads for the range the Reports tab shows: the tab's own report
 * plus the previous period and the last weeks, all under the same filters. Sessions and limit
 * adherence stay null until those reports exist. Null while the extra reports load or fail; the
 * card then shows nothing to copy.
 *
 * @example const dataset = usePromptDataset(inputs, state.report)
 */
export function usePromptDataset(
  inputs: RangeReportInputs,
  report: RangeReport,
): PromptDataset | null {
  const comparison = useComparisonReports(inputs);
  if (comparison === null || comparison.rangeKey !== rangeKeyOf(inputs.range)) return null;
  const { previousReport, weeklyReports } = comparison;
  return { report, previousReport, weeklyReports, sessions: null, limitAdherence: null };
}
