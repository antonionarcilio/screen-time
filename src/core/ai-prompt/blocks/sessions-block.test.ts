import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import { buildSessionsBlock } from './sessions-block';

const build = (dataset = buildFixtureDataset(), overrides = {}) =>
  buildSessionsBlock(dataset, optionsWith(overrides), FIXTURE_TEXTS);

describe('buildSessionsBlock', () => {
  it('summarizes count, average, longest and the share of sessions under a minute', () => {
    expect(build()).toBe('Sessions: 40 · average 4min · longest 35min · 25% under 1 minute.');
  });

  it('is omitted when the switch is off', () => {
    expect(build(buildFixtureDataset(), { includeSessions: false })).toBeNull();
  });

  it('is omitted without a sessions report or without sessions', () => {
    const dataset = buildFixtureDataset();
    expect(build({ ...dataset, sessions: null })).toBeNull();
    const none = {
      sessionCount: 0,
      averageMilliseconds: 0,
      longestMilliseconds: 0,
      shortSessionCount: 0,
    };
    expect(build({ ...dataset, sessions: none })).toBeNull();
  });
});
