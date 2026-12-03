import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import type { LimitAdherenceSummary } from '../prompt-dataset';
import { buildLimitsBlock } from './limits-block';

const build = (adherence: LimitAdherenceSummary | null, overrides = {}) =>
  buildLimitsBlock(
    { ...buildFixtureDataset(), limitAdherence: adherence },
    optionsWith(overrides),
    FIXTURE_TEXTS,
  );
const adherence = () => buildFixtureDataset().limitAdherence as LimitAdherenceSummary;
const exhaustion = (
  targetName: string,
  exhaustedDays: number,
  minute: number,
  extraMinutes: number,
) => ({
  targetName,
  exhaustedDays,
  averageMinuteOfDay: minute,
  extraMinutes,
});

describe('buildLimitsBlock', () => {
  it('reports adherence and a summary of the exhausted limit without naming it', () => {
    expect(build(adherence())).toBe(
      'Limits: 10 of 14 days within the limit (71%). ' +
        'One limit was reached on 4 of 7 days, around 20:05, with 12 extra min.',
    );
  });

  it('merges several exhausted limits: most days, day-weighted time, summed extra minutes', () => {
    const several = {
      ...adherence(),
      exhaustions: [exhaustion('a.com', 4, 20 * 60, 10), exhaustion('b.com', 2, 21 * 60, 5)],
    };
    expect(build(several)).toContain(
      '2 limits were reached on up to 4 of 7 days, around 20:20, with 15 extra min.',
    );
  });

  it('has no summary when no limit was reached', () => {
    expect(build({ ...adherence(), exhaustions: [] })).toBe(
      'Limits: 10 of 14 days within the limit (71%).',
    );
  });

  it('names the targets only when site names are on', () => {
    expect(build(adherence())).not.toContain('youtube.com');
    expect(build(adherence(), { includeSiteNames: true })).toContain(
      'youtube.com was reached on 4 of 7 days, around 20:05, with 12 extra min.',
    );
  });

  it('is omitted when the switch is off, without adherence or without enabled limits', () => {
    expect(build(adherence(), { includeLimits: false })).toBeNull();
    expect(build(null)).toBeNull();
    expect(build({ ...adherence(), limitDays: 0, daysWithinLimit: 0 })).toBeNull();
  });
});
