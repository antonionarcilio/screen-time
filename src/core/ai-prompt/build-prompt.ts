import type { PromptBlockBuilder } from './block-signature';
import { buildComparisonBlock } from './blocks/comparison-block';
import { buildContextBlock } from './blocks/context-block';
import { buildGoalBlock } from './blocks/goal-block';
import { buildHistoryBlock } from './blocks/history-block';
import { buildInstructionBlock } from './blocks/instruction-block';
import { buildLimitsBlock } from './blocks/limits-block';
import { buildResponseFormatBlock } from './blocks/response-format-block';
import { buildSessionsBlock } from './blocks/sessions-block';
import { buildSiteNamesBlock } from './blocks/site-names-block';
import { buildWeekDataBlock } from './blocks/week-data-block';
import type { PromptDataset } from './prompt-dataset';
import type { PromptOptions } from './prompt-options';
import type { PromptTexts } from './prompt-texts';

/** Blocks 1 to 10 of the spec, in the order they appear in the text. */
const BLOCKS_IN_ORDER: readonly PromptBlockBuilder[] = [
  buildInstructionBlock,
  buildContextBlock,
  buildWeekDataBlock,
  buildComparisonBlock,
  buildHistoryBlock,
  buildSessionsBlock,
  buildLimitsBlock,
  buildSiteNamesBlock,
  buildGoalBlock,
  buildResponseFormatBlock,
];

export interface BuiltPrompt {
  text: string;
  /** Spec numbers (1 to 10) of the blocks that made it into the text, for "n of 10 blocks". */
  includedBlocks: number[];
}

/**
 * Whether the period has any time to analyse; without it the UI disables "copy prompt".
 *
 * @example hasPromptData(dataset) // false for an empty week
 */
export function hasPromptData(dataset: PromptDataset): boolean {
  return dataset.report.totalMilliseconds > 0;
}

/**
 * Joins the included blocks, in order, with one blank line between them. A block that returns null
 * leaves no title, empty line or placeholder. By default the text holds totals and aggregates
 * only; site names enter solely through the `includeSiteNames` switch.
 *
 * @example buildPrompt(dataset, DEFAULT_PROMPT_OPTIONS, englishTexts).text
 */
export function buildPrompt(
  dataset: PromptDataset,
  options: PromptOptions,
  texts: PromptTexts,
): BuiltPrompt {
  const built = BLOCKS_IN_ORDER.map((block, index) => ({
    number: index + 1,
    text: block(dataset, options, texts),
  }));
  const included = built.filter(
    (block): block is { number: number; text: string } => block.text !== null,
  );
  return {
    text: included.map((block) => block.text).join('\n\n'),
    includedBlocks: included.map((block) => block.number),
  };
}
