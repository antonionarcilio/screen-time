import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import { buildInstructionBlock } from './instruction-block';

describe('buildInstructionBlock', () => {
  it('names the local days of a week period', () => {
    const block = buildInstructionBlock(buildFixtureDataset(), optionsWith({}), FIXTURE_TEXTS);
    expect(block).toBe('Coach. Week 03-02 to 03-08.');
  });

  it('says period instead of week when the range is not a week', () => {
    const options = optionsWith({ periodKind: 'period' });
    const block = buildInstructionBlock(buildFixtureDataset(), options, FIXTURE_TEXTS);
    expect(block).toBe('Coach. Period 03-02 to 03-08.');
  });
});
