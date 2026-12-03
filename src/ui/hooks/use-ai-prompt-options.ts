import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { translate } from '@/platform/translate';
import {
  readAiPromptOptions,
  type AiPromptOptions,
  type AiPromptOptionsChange,
} from '@/schemas/ai-prompt-options';
import { loadAiPromptOptions, updateAiPromptOptions } from '@/storage/ai-prompt-options-repository';

interface AiPromptOptionsControl {
  /** Null until the stored options are read. */
  options: AiPromptOptions | null;
  change: (change: AiPromptOptionsChange) => void;
}

/**
 * The stored AI prompt options, changeable one control at a time. A change shows at once and is
 * saved in the background (typing in the context field must not wait for storage); a failed save
 * raises an error toast. It reads storage once and does not follow other pages: this card is the
 * only editor, and re-reading after every keystroke would fight the text the user is typing.
 *
 * @example const { options, change } = useAiPromptOptions(); change({ includeSiteNames: true })
 */
export function useAiPromptOptions(): AiPromptOptionsControl {
  const [options, setOptions] = useState<AiPromptOptions | null>(null);
  useEffect(() => {
    let active = true;
    const show = (loaded: AiPromptOptions) => active && setOptions(loaded);
    loadAiPromptOptions().then(show, () => show(readAiPromptOptions(undefined)));
    return () => {
      active = false;
    };
  }, []);
  const change = useCallback((change: AiPromptOptionsChange) => {
    setOptions((current) => (current === null ? current : { ...current, ...change }));
    updateAiPromptOptions(change).catch((error: Error) =>
      toast.error(translate('settingsSaveFailed', [error.message])),
    );
  }, []);
  return { options, change };
}
