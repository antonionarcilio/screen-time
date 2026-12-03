import { describe, expect, it } from 'vitest';
import {
  aiPromptOptionsChangeSchema,
  DEFAULT_AI_PROMPT_OPTIONS,
  readAiPromptOptions,
} from './ai-prompt-options';

describe('readAiPromptOptions', () => {
  it('reads nothing stored as the spec defaults', () => {
    expect(readAiPromptOptions(undefined)).toEqual(DEFAULT_AI_PROMPT_OPTIONS);
  });

  it('keeps valid stored values', () => {
    const stored = { includeSiteNames: true, goal: 'planWeek', context: 'Night shifts' };
    expect(readAiPromptOptions(stored)).toEqual({ ...DEFAULT_AI_PROMPT_OPTIONS, ...stored });
  });

  it.each([null, 'text', 42, []])('falls back to the defaults for %j', (stored) => {
    expect(readAiPromptOptions(stored)).toEqual(DEFAULT_AI_PROMPT_OPTIONS);
  });

  it('falls back to the default of each invalid field and keeps the valid ones', () => {
    const stored = { goal: 'nonsense', includeHistory: 'yes', compareWithPrevious: false };
    expect(readAiPromptOptions(stored)).toEqual({
      ...DEFAULT_AI_PROMPT_OPTIONS,
      compareWithPrevious: false,
    });
  });

  it('falls back to an empty context when the text is longer than 500 characters', () => {
    expect(readAiPromptOptions({ context: 'a'.repeat(501) }).context).toBe('');
  });

  it('never carries the period kind, which follows the selected range', () => {
    expect(readAiPromptOptions({ periodKind: 'period' })).not.toHaveProperty('periodKind');
  });
});

describe('aiPromptOptionsChangeSchema', () => {
  it('rejects an unknown goal, naming the value and the expected shape', () => {
    const result = aiPromptOptionsChangeSchema.safeParse({ goal: 'nonsense' });
    expect(result.error?.issues[0]?.message).toMatch(
      /Invalid goal: got "nonsense", expected one of/,
    );
  });

  it('rejects an unknown field', () => {
    expect(aiPromptOptionsChangeSchema.safeParse({ periodKind: 'week' }).success).toBe(false);
  });
});
