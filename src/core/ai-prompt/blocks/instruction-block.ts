import type { PromptBlockBuilder } from '../block-signature';
import { fillTemplate } from '../prompt-texts';

/**
 * Block 1: the coach role and the period. Always present.
 *
 * @example buildInstructionBlock(dataset, options, texts) // 'Coach. Week 03-02 to 03-08.'
 */
export const buildInstructionBlock: PromptBlockBuilder = (dataset, options, texts) => {
  const { firstDay, lastDay } = dataset.report.range;
  const template = options.periodKind === 'week' ? texts.instructionWeek : texts.instructionPeriod;
  return fillTemplate(template, {
    start: texts.formatDay(firstDay),
    end: texts.formatDay(lastDay),
  });
};
