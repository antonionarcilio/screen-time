import { describe, expect, it } from 'vitest';
import { buildFixtureDataset } from './prompt-fixtures';
import { getPromptAvailability } from './prompt-availability';

describe('getPromptAvailability', () => {
  it('offers every switch when its data exists', () => {
    expect(getPromptAvailability(buildFixtureDataset())).toEqual({
      history: true,
      sessions: true,
      limits: true,
    });
  });

  it('turns off sessions and limits while their reports do not exist', () => {
    const dataset = { ...buildFixtureDataset(), sessions: null, limitAdherence: null };
    expect(getPromptAvailability(dataset)).toMatchObject({ sessions: false, limits: false });
  });

  it('turns off limits when no limit is enabled', () => {
    const fixture = buildFixtureDataset();
    const adherence = { ...fixture.limitAdherence!, limitDays: 0 };
    expect(getPromptAvailability({ ...fixture, limitAdherence: adherence }).limits).toBe(false);
  });

  it('turns off the history with fewer than two weeks that have time', () => {
    const fixture = buildFixtureDataset();
    const weeklyReports = fixture.weeklyReports.map((week, index) =>
      index === fixture.weeklyReports.length - 1 ? week : { ...week, totalMilliseconds: 0 },
    );
    expect(getPromptAvailability({ ...fixture, weeklyReports }).history).toBe(false);
  });
});
