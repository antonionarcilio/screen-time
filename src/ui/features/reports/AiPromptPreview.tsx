import { InfoIcon } from 'lucide-react';
import type { BuiltPrompt } from '@/core/ai-prompt/build-prompt';
import { translate } from '@/platform/translate';
import { Alert, AlertDescription, AlertTitle } from '@/ui/components/ui/alert';

/** The text exactly as "Copy prompt" will write it, with the number of blocks and characters. */
export function AiPromptPreview({ prompt }: { prompt: BuiltPrompt }) {
  const stats = translate('aiPromptPreviewStats', [
    String(prompt.includedBlocks.length),
    String(prompt.text.length),
  ]);
  return (
    <div className="bg-muted flex min-w-0 flex-1 flex-col gap-2 rounded-md p-4">
      <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold">{translate('aiPromptPreviewLabel')}</span>
        <span>{stats}</span>
      </div>
      <div
        data-testid="ai-prompt-preview"
        className="text-[13px] leading-[1.55] whitespace-pre-wrap"
      >
        {prompt.text}
      </div>
    </div>
  );
}

/** Stands where the preview would be while the range has no time to analyse. */
export function AiPromptNoData() {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <Alert tone="info" role="status">
        <InfoIcon />
        <AlertTitle>{translate('aiPromptNoDataTitle')}</AlertTitle>
        <AlertDescription>{translate('aiPromptNoData')}</AlertDescription>
      </Alert>
    </div>
  );
}
