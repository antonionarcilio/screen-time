import { earliestStart, selectableWeeks, stepWeek, weekContaining } from './week-selection';

const SAO_PAULO = 'America/Sao_Paulo';
// Wednesday 2026-03-18 12:00 in Sao Paulo (UTC-3): the current week starts Sunday 2026-03-15.
const now = Date.UTC(2026, 2, 18, 15, 0);
const selectable = selectableWeeks({
  oldestStartedAt: Date.UTC(2026, 1, 25, 15, 0), // Wednesday 2026-02-25
  nowMilliseconds: now,
  timeZone: SAO_PAULO,
});

describe('selectable weeks', () => {
  it('runs from the week of the oldest interval to the current week', () => {
    expect(selectable).toEqual({
      earliest: '2026-02-22',
      latest: '2026-03-15',
      today: '2026-03-18',
    });
  });

  it('leaves only the current week when nothing is recorded', () => {
    const empty = selectableWeeks({
      oldestStartedAt: null,
      nowMilliseconds: now,
      timeZone: SAO_PAULO,
    });
    expect(empty.earliest).toBe('2026-03-15');
    expect(empty.latest).toBe('2026-03-15');
  });

  it('reads the week boundary in the time zone, not in UTC', () => {
    // 01:00 UTC on Sunday 2026-03-22 is still Saturday night in Sao Paulo.
    const lateSaturday = Date.UTC(2026, 2, 22, 1, 0);
    const input = { oldestStartedAt: null, nowMilliseconds: lateSaturday };
    expect(selectableWeeks({ ...input, timeZone: SAO_PAULO }).latest).toBe('2026-03-15');
    expect(selectableWeeks({ ...input, timeZone: 'UTC' }).latest).toBe('2026-03-22');
  });

  it('never puts the earliest week in the future', () => {
    const future = selectableWeeks({
      oldestStartedAt: Date.UTC(2026, 3, 1),
      nowMilliseconds: now,
      timeZone: SAO_PAULO,
    });
    expect(future.earliest).toBe('2026-03-15');
  });
});

describe('moving between weeks', () => {
  it('steps by whole weeks and stops at both ends', () => {
    expect(stepWeek('2026-03-08', 1, selectable)).toBe('2026-03-15');
    expect(stepWeek('2026-03-15', 1, selectable)).toBe('2026-03-15');
    expect(stepWeek('2026-03-01', -1, selectable)).toBe('2026-02-22');
    expect(stepWeek('2026-02-22', -1, selectable)).toBe('2026-02-22');
  });

  it('crosses a year boundary', () => {
    const wide = selectableWeeks({
      oldestStartedAt: Date.UTC(2025, 11, 1),
      nowMilliseconds: now,
      timeZone: 'UTC',
    });
    expect(stepWeek('2026-01-04', -1, wide)).toBe('2025-12-28');
  });

  it('picks the Sunday-to-Saturday week of a day, clamped to the selectable range', () => {
    expect(weekContaining('2026-03-07', selectable)).toBe('2026-03-01');
    expect(weekContaining('2026-03-14', selectable)).toBe('2026-03-08');
    expect(weekContaining('2026-03-15', selectable)).toBe('2026-03-15');
    expect(weekContaining('2026-01-10', selectable)).toBe('2026-02-22');
    expect(weekContaining('2026-04-10', selectable)).toBe('2026-03-15');
  });
});

describe('earliest start', () => {
  it('takes the smallest known start and ignores missing ones', () => {
    expect(earliestStart([300, null, 100, undefined])).toBe(100);
    expect(earliestStart([null])).toBeNull();
  });
});
