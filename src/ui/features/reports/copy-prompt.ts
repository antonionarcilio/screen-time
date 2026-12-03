import { toast } from 'sonner';
import { translate } from '@/platform/translate';

function describeCause(error: unknown): string {
  if (error instanceof Error && error.message !== '') return error.message;
  return String(error);
}

/**
 * Writes the prompt to the clipboard and tells the user how it went. Call it only from the click
 * on "Copy prompt": the clipboard is never touched without that action. A refusal (no permission,
 * unfocused document) becomes an error toast that names the cause.
 *
 * @example <Button onClick={() => void copyPrompt(prompt.text)}>Copy prompt</Button>
 */
export async function copyPrompt(promptText: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(promptText);
    toast.success(translate('aiPromptCopySuccess'));
  } catch (error) {
    toast.error(translate('aiPromptCopyFailed', [describeCause(error)]));
  }
}
