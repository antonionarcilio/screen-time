import type { PromptBlockBuilder } from '../block-signature';
import { MAXIMUM_CONTEXT_LENGTH } from '../prompt-options';
import { fillTemplate } from '../prompt-texts';

/**
 * Block 2: what the user says about themselves. Left out when blank after trimming.
 *
 * @example buildContextBlock(dataset, { ...options, context: 'Night shifts' }, texts) // 'User context: Night shifts'
 */
export const buildContextBlock: PromptBlockBuilder = (_dataset, options, texts) => {
  const text = options.context.trim();
  if (text === '') return null;
  if (text.length > MAXIMUM_CONTEXT_LENGTH) {
    throw new Error(
      `Invalid prompt context: got ${text.length} characters, expected at most ${MAXIMUM_CONTEXT_LENGTH}`,
    );
  }
  return fillTemplate(texts.context, { text });
};
