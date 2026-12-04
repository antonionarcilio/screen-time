import type { LimitAdherence } from '../limits/limit-adherence';
import type { SessionSummary } from '../reporting/session-summary';
import { toLimitAdherenceSummary, toSessionsSummary } from './dataset-adapters';

const emptyGroup = { count: 0, totalMilliseconds: 0, averageMilliseconds: 0 };

describe('toSessionsSummary', () => {
  it('keeps what the sessions block reads', () => {
    const summary: SessionSummary = {
      sessionCount: 10,
      totalMilliseconds: 600_000,
      averageMilliseconds: 60_000,
      longestMilliseconds: 300_000,
      underOneMinuteCount: 4,
      short: emptyGroup,
      medium: emptyGroup,
      long: emptyGroup,
    };
    expect(toSessionsSummary(summary)).toEqual({
      sessionCount: 10,
      averageMilliseconds: 60_000,
      longestMilliseconds: 300_000,
      shortSessionCount: 4,
    });
  });

  it('is null without sessions', () => {
    expect(toSessionsSummary(null)).toBeNull();
  });
});

describe('toLimitAdherenceSummary', () => {
  const adherence: LimitAdherence = {
    rows: [],
    limitDays: 14,
    daysWithinLimit: 10,
    periodDays: 7,
    extraMinutes: 5,
    reachedLimitDays: 4,
    exhaustions: [{ targetName: 'A', exhaustedDays: 4, averageMinuteOfDay: 600, extraMinutes: 5 }],
    unlimitedSite: null,
  };

  it('keeps what the limits block reads', () => {
    expect(toLimitAdherenceSummary(adherence)).toEqual({
      limitDays: 14,
      daysWithinLimit: 10,
      periodDays: 7,
      exhaustions: adherence.exhaustions,
    });
  });

  it('is null when no limit is enabled', () => {
    expect(toLimitAdherenceSummary({ ...adherence, limitDays: 0 })).toBeNull();
  });
});
