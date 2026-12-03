import { useMemo } from 'react';
import { buildPrompt, hasPromptData } from '@/core/ai-prompt/build-prompt';
import {
  getPromptAvailability,
  type PromptAvailability,
} from '@/core/ai-prompt/prompt-availability';
import { periodKindOf } from '@/core/ai-prompt/prompt-periods';
import type { RangeReport } from '@/core/reporting/range-report';
import { toPromptOptions } from '@/schemas/ai-prompt-options';
import { useAiPromptOptions } from '@/ui/hooks/use-ai-prompt-options';
import { AiPromptCardView } from './AiPromptCardView';
import { readPromptTexts } from './ai-prompt-texts';
import { copyPrompt } from './copy-prompt';
import { usePromptDataset } from './use-prompt-dataset';
import type { RangeReportInputs } from './use-range-report';

const NOTHING_AVAILABLE: PromptAvailability = { history: false, sessions: false, limits: false };

interface AiPromptCardProps {
  /** What the Reports tab queries with; the card asks for the comparison reports the same way. */
  inputs: RangeReportInputs;
  /** The tab's own report, so the card agrees with the charts above it. */
  report: RangeReport;
}

/**
 * "AI analysis" card of the Reports tab. It builds the prompt from the report the tab shows (plus
 * the previous period and the last weeks under the same filters) and the stored options, and
 * copies it when the user clicks. Nothing is sent anywhere.
 *
 * @example <AiPromptCard inputs={inputs} report={state.report} />
 */
export function AiPromptCard({ inputs, report }: AiPromptCardProps) {
  const { options, change } = useAiPromptOptions();
  const dataset = usePromptDataset(inputs, report);
  const periodKind = periodKindOf(inputs.range);
  const prompt = useMemo(() => {
    if (options === null || dataset === null || !hasPromptData(dataset)) return null;
    return buildPrompt(dataset, toPromptOptions(options, periodKind), readPromptTexts());
  }, [options, dataset, periodKind]);
  const waitingForReports = dataset === null && report.totalMilliseconds > 0;
  if (options === null || waitingForReports) return null;
  return (
    <AiPromptCardView
      options={options}
      availability={dataset === null ? NOTHING_AVAILABLE : getPromptAvailability(dataset)}
      prompt={prompt}
      onChange={change}
      onCopy={(promptText) => void copyPrompt(promptText)}
    />
  );
}
