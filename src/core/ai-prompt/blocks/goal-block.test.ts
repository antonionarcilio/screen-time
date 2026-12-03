import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import { buildGoalBlock } from './goal-block';

describe('buildGoalBlock', () => {
  it.each([
    ['lessDistraction', 'Goal: less distraction.'],
    ['planWeek', 'Goal: plan the next week.'],
    ['patterns', 'Goal: understand my patterns.'],
  ] as const)('writes the sentence of the %s goal', (goal, sentence) => {
    expect(buildGoalBlock(buildFixtureDataset(), optionsWith({ goal }), FIXTURE_TEXTS)).toBe(
      sentence,
    );
  });
});
