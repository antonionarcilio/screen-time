import { z } from 'zod';
import {
  DEFAULT_PROMPT_OPTIONS,
  MAXIMUM_CONTEXT_LENGTH,
  type PromptOptions,
} from '@/core/ai-prompt/prompt-options';
import { shapeError } from './shape-error';

export const PROMPT_GOALS = ['lessDistraction', 'planWeek', 'patterns'] as const;

const goalError = shapeError('goal', `one of ${PROMPT_GOALS.join(', ')}`);
const switchError = shapeError('switch', 'true or false');
const contextError = shapeError(
  'context',
  `a text of at most ${MAXIMUM_CONTEXT_LENGTH} characters`,
);

const goalField = z.enum(PROMPT_GOALS, { error: goalError });
const switchField = z.boolean({ error: switchError });
const contextField = z.string({ error: contextError }).max(MAXIMUM_CONTEXT_LENGTH, {
  error: contextError,
});

// The period kind is left out on purpose: it follows the range selected in the Reports tab.
const optionFields = {
  context: contextField,
  compareWithPrevious: switchField,
  includeHistory: switchField,
  includeSessions: switchField,
  includeLimits: switchField,
  includeSiteNames: switchField,
  goal: goalField,
};

/** The spec defaults, minus the period kind that follows the selected range. */
export const DEFAULT_AI_PROMPT_OPTIONS = {
  context: DEFAULT_PROMPT_OPTIONS.context,
  compareWithPrevious: DEFAULT_PROMPT_OPTIONS.compareWithPrevious,
  includeHistory: DEFAULT_PROMPT_OPTIONS.includeHistory,
  includeSessions: DEFAULT_PROMPT_OPTIONS.includeSessions,
  includeLimits: DEFAULT_PROMPT_OPTIONS.includeLimits,
  includeSiteNames: DEFAULT_PROMPT_OPTIONS.includeSiteNames,
  goal: DEFAULT_PROMPT_OPTIONS.goal,
};

// Each field falls back to its own default: one bad value must not reset the user's other choices.
const storedOptionsSchema = z.object({
  context: contextField.catch(DEFAULT_AI_PROMPT_OPTIONS.context),
  compareWithPrevious: switchField.catch(DEFAULT_AI_PROMPT_OPTIONS.compareWithPrevious),
  includeHistory: switchField.catch(DEFAULT_AI_PROMPT_OPTIONS.includeHistory),
  includeSessions: switchField.catch(DEFAULT_AI_PROMPT_OPTIONS.includeSessions),
  includeLimits: switchField.catch(DEFAULT_AI_PROMPT_OPTIONS.includeLimits),
  includeSiteNames: switchField.catch(DEFAULT_AI_PROMPT_OPTIONS.includeSiteNames),
  goal: goalField.catch(DEFAULT_AI_PROMPT_OPTIONS.goal),
});

/** The options the user chose for the AI prompt, as kept in `storage.local`. */
export type AiPromptOptions = z.infer<typeof storedOptionsSchema>;

/** A change to some options: any subset of the fields, each validated like in the full shape. */
export const aiPromptOptionsChangeSchema = z.object(optionFields).partial().strict();

export type AiPromptOptionsChange = z.infer<typeof aiPromptOptionsChangeSchema>;

/**
 * Reads the stored value as options. Anything unusable (never saved, wrong type, a hand-edited
 * field) reads as the spec defaults, field by field, so the card always has something to show.
 *
 * @example readAiPromptOptions(await readLocalValue('aiPromptOptions'))
 */
export function readAiPromptOptions(stored: unknown): AiPromptOptions {
  const isRecord = typeof stored === 'object' && stored !== null && !Array.isArray(stored);
  const candidate = isRecord ? stored : {};
  return storedOptionsSchema.parse(candidate);
}

/** Builds the options the prompt builder reads from the stored ones and the selected period. */
export function toPromptOptions(
  stored: AiPromptOptions,
  periodKind: PromptOptions['periodKind'],
): PromptOptions {
  return { ...stored, periodKind };
}
