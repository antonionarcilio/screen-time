import { useId } from 'react';
import type { BuiltPrompt } from '@/core/ai-prompt/build-prompt';
import type { PromptAvailability } from '@/core/ai-prompt/prompt-availability';
import { translate } from '@/platform/translate';
import type { AiPromptOptions, AiPromptOptionsChange } from '@/schemas/ai-prompt-options';
import { Button } from '@/ui/components/ui/button';
import { AiPromptNoData, AiPromptPreview } from './AiPromptPreview';
import { AiPromptOptionsPanel } from './AiPromptOptionsPanel';

export interface AiPromptCardViewProps {
  options: AiPromptOptions;
  availability: PromptAvailability;
  /** The built prompt, or null when the range has no time to analyse. */
  prompt: BuiltPrompt | null;
  onChange: (change: AiPromptOptionsChange) => void;
  onCopy: (promptText: string) => void;
  /** Saves the report's figures as a local file. */
  onExport: (format: 'csv' | 'json') => void;
}

function CardHeading({ titleId }: { titleId: string }) {
  return (
    <header className="flex flex-col gap-0.5">
      <h3 id={titleId} className="text-base font-semibold tracking-[-0.2px]">
        {translate('aiPromptTitle')}
      </h3>
      <p className="text-muted-foreground text-xs">{translate('aiPromptSubtitle')}</p>
    </header>
  );
}

function CardActions(props: Pick<AiPromptCardViewProps, 'prompt' | 'onCopy' | 'onExport'>) {
  const { prompt, onCopy, onExport } = props;
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button disabled={prompt === null} onClick={() => prompt && onCopy(prompt.text)}>
        {translate('aiPromptCopyAction')}
      </Button>
      <Button variant="outline" disabled={prompt === null} onClick={() => onExport('csv')}>
        {translate('aiPromptExportCsv')}
      </Button>
      <Button variant="outline" disabled={prompt === null} onClick={() => onExport('json')}>
        {translate('aiPromptExportJson')}
      </Button>
      <p className="text-muted-foreground text-xs">{translate('aiPromptPrivacyNote')}</p>
    </div>
  );
}

/**
 * The "AI analysis" card of the Reports tab: the preview of the prompt beside its controls, and
 * the copy action. Presentational: the container supplies the options, the built prompt and what
 * copying does, which is also how the gallery draws it in each state.
 *
 * @example <AiPromptCardView options={options} availability={availability} prompt={prompt} onChange={change} onCopy={copy} />
 */
export function AiPromptCardView(props: AiPromptCardViewProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="bg-background text-foreground flex flex-col gap-4 rounded-lg border p-5"
    >
      <CardHeading titleId={titleId} />
      <div className="flex flex-col gap-5 lg:flex-row">
        {props.prompt ? <AiPromptPreview prompt={props.prompt} /> : <AiPromptNoData />}
        <AiPromptOptionsPanel
          options={props.options}
          availability={props.availability}
          onChange={props.onChange}
        />
      </div>
      <CardActions prompt={props.prompt} onCopy={props.onCopy} onExport={props.onExport} />
    </section>
  );
}
