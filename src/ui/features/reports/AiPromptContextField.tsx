import { useId } from 'react';
import { MAXIMUM_CONTEXT_LENGTH } from '@/core/ai-prompt/prompt-options';
import { translate } from '@/platform/translate';

const TEXTAREA_CLASS =
  'border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-16 w-full resize-none rounded-sm border p-2 text-xs leading-[1.45] outline-none focus-visible:ring-[3px]';

/** The free text of block 2, up to 500 characters; an empty field leaves the block out. */
export function AiPromptContextField(props: { value: string; onChange: (value: string) => void }) {
  const identifier = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={identifier} className="text-[13px] leading-4 font-semibold">
        {translate('aiPromptContextLabel')}
      </label>
      <textarea
        id={identifier}
        className={TEXTAREA_CLASS}
        value={props.value}
        maxLength={MAXIMUM_CONTEXT_LENGTH}
        onChange={(event) => props.onChange(event.target.value)}
      />
      <p className="text-muted-foreground text-xs">{translate('aiPromptContextCaption')}</p>
    </div>
  );
}
