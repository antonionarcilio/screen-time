import { toLimitAdherenceSummary, toSessionsSummary } from '@/core/ai-prompt/dataset-adapters';
import type { PromptDataset } from '@/core/ai-prompt/prompt-dataset';
import type { RangeReport } from '@/core/reporting/range-report';
import type { ReportInsights } from './use-report-insights';

/**
 * Everything the prompt builder reads for the range the Reports tab shows: the tab's own report,
 * the previous period and the last weeks (all under the same filters), the sessions and the limit
 * adherence. They are the very numbers the cards show, so the prompt never disagrees with the tab.
 *
 * @example const dataset = toPromptDataset(state.report, insights)
 */
export function toPromptDataset(report: RangeReport, insights: ReportInsights): PromptDataset {
  const { comparison, sessions, adherence } = insights;
  return {
    report,
    previousReport: comparison.previousReport,
    weeklyReports: comparison.weeklyReports,
    sessions: toSessionsSummary(sessions),
    limitAdherence: adherence === null ? null : toLimitAdherenceSummary(adherence),
  };
}
