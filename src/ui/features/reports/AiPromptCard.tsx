import { useMemo } from 'react';
import { buildPrompt, hasPromptData } from '@/core/ai-prompt/build-prompt';
import {
  getPromptAvailability,
  type PromptAvailability,
} from '@/core/ai-prompt/prompt-availability';
import { periodKindOf } from '@/core/ai-prompt/prompt-periods';
import type { RangeReport } from '@/core/reporting/range-report';
import type { ReportRange } from '@/core/reporting/report-range';
import { toPromptOptions, type AiPromptOptions } from '@/schemas/ai-prompt-options';
import { useAiPromptOptions } from '@/ui/hooks/use-ai-prompt-options';
import { AiPromptCardView } from './AiPromptCardView';
import { readPromptTexts } from './ai-prompt-texts';
import { copyPrompt } from './copy-prompt';
import { exportReport } from './export-report';
import { toPromptDataset } from './use-prompt-dataset';
import type { ReportInsights } from './use-report-insights';

const NOTHING_AVAILABLE: PromptAvailability = { history: false, sessions: false, limits: false };

interface AiPromptCardProps {
  range: ReportRange;
  /** The tab's own report, so the card agrees with the charts above it. */
  report: RangeReport;
  /** Comparison, sessions and limits as the cards above show them; null while they load. */
  insights: ReportInsights | null;
}

function useBuiltPrompt(props: AiPromptCardProps, options: AiPromptOptions | null) {
  const { range, report, insights } = props;
  const dataset = useMemo(
    () => (insights === null ? null : toPromptDataset(report, insights)),
    [report, insights],
  );
  const periodKind = periodKindOf(range);
  const prompt = useMemo(() => {
    if (options === null || dataset === null || !hasPromptData(dataset)) return null;
    return buildPrompt(dataset, toPromptOptions(options, periodKind), readPromptTexts());
  }, [options, dataset, periodKind]);
  return { dataset, prompt };
}

/**
 * "AI analysis" card of the Reports tab. It builds the prompt from the report the tab shows (plus
 * the previous period and the last weeks under the same filters) and the stored options, and
 * copies it when the user clicks. Nothing is sent anywhere.
 *
 * @example <AiPromptCard range={range} report={state.report} insights={insights} />
 */
export function AiPromptCard(props: AiPromptCardProps) {
  const { options, change } = useAiPromptOptions();
  const { dataset, prompt } = useBuiltPrompt(props, options);
  const { report, range } = props;
  const waitingForReports = dataset === null && report.totalMilliseconds > 0;
  if (options === null || waitingForReports) return null;
  return (
    <AiPromptCardView
      options={options}
      availability={dataset === null ? NOTHING_AVAILABLE : getPromptAvailability(dataset)}
      prompt={prompt}
      onChange={change}
      onCopy={(promptText) => void copyPrompt(promptText)}
      onExport={(format) => exportReport(report, range, format)}
    />
  );
}
