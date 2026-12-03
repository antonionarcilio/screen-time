import type { PromptBlockBuilder } from '../block-signature';

/**
 * Block 10: how to answer. Always present; its last sentence (facts versus assumptions) is
 * mandatory because it reduces answers with invented causes.
 *
 * @example buildResponseFormatBlock(dataset, options, texts) // 'Answer with: 1) what changed, ...'
 */
export const buildResponseFormatBlock: PromptBlockBuilder = (_dataset, _options, texts) =>
  texts.responseFormat;
