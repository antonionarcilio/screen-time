import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import { buildResponseFormatBlock } from './response-format-block';

describe('buildResponseFormatBlock', () => {
  it('always asks for the fixed answer format, including facts versus assumptions', () => {
    const block = buildResponseFormatBlock(buildFixtureDataset(), optionsWith({}), FIXTURE_TEXTS);
    expect(block).toBe(FIXTURE_TEXTS.responseFormat);
    expect(block).toContain('Separate facts from assumptions');
  });
});
