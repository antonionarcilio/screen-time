import { describe, expect, it } from 'vitest';
import { periodKindOf, previousPeriod, trailingWeeks } from './prompt-periods';

describe('periodKindOf', () => {
  it('calls a range of exactly seven days a week', () => {
    expect(periodKindOf({ firstDay: '2026-03-02', lastDay: '2026-03-08' })).toBe('week');
  });

  it('calls any other length a period', () => {
    expect(periodKindOf({ firstDay: '2026-03-02', lastDay: '2026-03-02' })).toBe('period');
    expect(periodKindOf({ firstDay: '2026-03-01', lastDay: '2026-03-30' })).toBe('period');
  });
});

describe('previousPeriod', () => {
  it('is the same number of days right before the range', () => {
    expect(previousPeriod({ firstDay: '2026-03-02', lastDay: '2026-03-08' })).toEqual({
      firstDay: '2026-02-23',
      lastDay: '2026-03-01',
    });
  });

  it('works for a one-day range and across a month boundary', () => {
    expect(previousPeriod({ firstDay: '2026-03-01', lastDay: '2026-03-01' })).toEqual({
      firstDay: '2026-02-28',
      lastDay: '2026-02-28',
    });
  });
});

describe('trailingWeeks', () => {
  it('lists consecutive seven-day weeks ending on the last day, oldest first', () => {
    expect(trailingWeeks('2026-03-08', 3)).toEqual([
      { firstDay: '2026-02-16', lastDay: '2026-02-22' },
      { firstDay: '2026-02-23', lastDay: '2026-03-01' },
      { firstDay: '2026-03-02', lastDay: '2026-03-08' },
    ]);
  });
});
