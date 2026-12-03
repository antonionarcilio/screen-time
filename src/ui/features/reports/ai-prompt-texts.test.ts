import { beforeEach, describe, expect, it } from 'vitest';
import { buildPrompt } from '@/core/ai-prompt/build-prompt';
import { buildFixtureDataset, optionsWith } from '@/core/ai-prompt/prompt-fixtures';
import { applyLanguageOverride } from '@/platform/translate';
import { installEnglishTranslations } from '@/testing/install-translations';
import { readPromptTexts } from './ai-prompt-texts';

const everythingOn = optionsWith({ includeSiteNames: true, context: 'Night shifts' });

describe('readPromptTexts', () => {
  beforeEach(installEnglishTranslations);

  it('lets the builder fill every block in English, with no placeholder left over', () => {
    const { text, includedBlocks } = buildPrompt(
      buildFixtureDataset(),
      everythingOn,
      readPromptTexts(),
    );
    expect(includedBlocks).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(text).not.toMatch(/\{\w+\}/);
    expect(text).toContain('Analyse my browser use in the week of 03/02 to 03/08');
    expect(text).toContain('Heaviest day: Monday 03/02, 2h');
  });

  it('writes the same prompt in Portuguese when the language is Portuguese', () => {
    applyLanguageOverride('pt_BR');
    const { text } = buildPrompt(buildFixtureDataset(), everythingOn, readPromptTexts());
    expect(text).not.toMatch(/\{\w+\}/);
    expect(text).toContain('na semana de 02/03 a 08/03');
    expect(text).toContain('Dia mais pesado: segunda 02/03');
    expect(text).toContain('Sem categoria');
  });
});
