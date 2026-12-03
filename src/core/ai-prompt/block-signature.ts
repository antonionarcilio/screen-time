import type { PromptDataset } from './prompt-dataset';
import type { PromptOptions } from './prompt-options';
import type { PromptTexts } from './prompt-texts';

/** A block is a pure function; `null` means "leave this block out" (no title, no blank line). */
export type PromptBlockBuilder = (
  dataset: PromptDataset,
  options: PromptOptions,
  texts: PromptTexts,
) => string | null;
