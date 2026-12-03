import { compareWithYesterday, millisecondsSameTimeYesterday } from './day-comparison';

const MINUTE = 60_000;
const at = (day: number, hour: number, minute = 0) => Date.UTC(2026, 0, day, hour, minute);

describe('compareWithYesterday', () => {
  it('reports the rounded percent below yesterday', () => {
    expect(compareWithYesterday(94 * MINUTE, 100 * MINUTE)).toEqual({
      direction: 'down',
      percent: 6,
    });
  });

  it('reports the rounded percent above yesterday', () => {
    expect(compareWithYesterday(150 * MINUTE, 100 * MINUTE)).toEqual({
      direction: 'up',
      percent: 50,
    });
  });

  it('reports "same" when the difference rounds to zero', () => {
    expect(compareWithYesterday(1000 * MINUTE, 1001 * MINUTE).direction).toBe('same');
  });

  it('has nothing to compare against when yesterday had no time', () => {
    expect(compareWithYesterday(10 * MINUTE, 0)).toEqual({ direction: 'unavailable', percent: 0 });
  });
});

describe('millisecondsSameTimeYesterday', () => {
  it('counts only the part of yesterday up to the same time of day', () => {
    const total = millisecondsSameTimeYesterday({
      intervals: [{ startedAt: at(14, 9), endedAt: at(14, 11) }],
      now: at(15, 10),
      timeZone: 'UTC',
    });
    expect(total).toBe(60 * MINUTE);
  });

  it('ignores today and older days', () => {
    const total = millisecondsSameTimeYesterday({
      intervals: [
        { startedAt: at(13, 9), endedAt: at(13, 10) },
        { startedAt: at(15, 8), endedAt: at(15, 9) },
      ],
      now: at(15, 10),
      timeZone: 'UTC',
    });
    expect(total).toBe(0);
  });
});
