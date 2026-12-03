import { onLocalValueChanged, readLocalValue, writeLocalValue } from '@/platform/local-storage';
import {
  aiPromptOptionsChangeSchema,
  readAiPromptOptions,
  type AiPromptOptions,
} from '@/schemas/ai-prompt-options';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { createMutationQueue } from './mutation-queue';

export const AI_PROMPT_OPTIONS_STORAGE_KEY = 'aiPromptOptions';
const enqueueMutation = createMutationQueue();

/** Stored options; anything missing or invalid reads as its default, so this never throws on data. */
export async function loadAiPromptOptions(): Promise<AiPromptOptions> {
  return readAiPromptOptions(await readLocalValue(AI_PROMPT_OPTIONS_STORAGE_KEY));
}

/**
 * Changes some options and keeps the rest. An invalid value throws an error naming the value and
 * the expected shape, and nothing is written.
 *
 * @example await updateAiPromptOptions({ includeSiteNames: true })
 */
export function updateAiPromptOptions(change: unknown): Promise<AiPromptOptions> {
  return enqueueMutation(async () => {
    const validChange = parseOrThrow(
      aiPromptOptionsChangeSchema,
      change,
      'AI prompt options change',
    );
    const updated = { ...(await loadAiPromptOptions()), ...validChange };
    await writeLocalValue(AI_PROMPT_OPTIONS_STORAGE_KEY, updated);
    return updated;
  });
}

/** Subscribes to option changes from any extension page. Returns the unsubscribe function. */
export function onAiPromptOptionsChanged(listener: () => void): () => void {
  return onLocalValueChanged(AI_PROMPT_OPTIONS_STORAGE_KEY, listener);
}
