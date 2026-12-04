import { buildTodayAgainstYesterday } from './today-against-yesterday';

const HOUR = 3_600_000;
const YESTERDAY = Date.UTC(2026, 2, 10);
const TODAY = Date.UTC(2026, 2, 11);
const NOW = TODAY + 12 * HOUR;

function span(hostname: string, startedAt: number, hours: number) {
  return { hostname, startedAt, endedAt: startedAt + hours * HOUR };
}

const baseInput = { rules: [], timeZone: 'UTC', now: NOW };

describe('buildTodayAgainstYesterday', () => {
  it('compares today so far with yesterday up to the same time of day', () => {
    const result = buildTodayAgainstYesterday({
      ...baseInput,
      intervals: [
        span('a.com', YESTERDAY + 8 * HOUR, 2),
        span('a.com', YESTERDAY + 14 * HOUR, 5),
        span('a.com', TODAY + 8 * HOUR, 3),
      ],
    });
    expect(result.todayMilliseconds).toBe(3 * HOUR);
    expect(result.comparison).toEqual({ direction: 'up', percent: 50 });
  });

  it('cuts an interval that crosses the same time of day yesterday', () => {
    const result = buildTodayAgainstYesterday({
      ...baseInput,
      intervals: [span('a.com', YESTERDAY + 10 * HOUR, 4), span('a.com', TODAY + 10 * HOUR, 1)],
    });
    expect(result.comparison).toEqual({ direction: 'down', percent: 50 });
  });

  it('has nothing to compare when yesterday had no time yet', () => {
    const result = buildTodayAgainstYesterday({
      ...baseInput,
      intervals: [span('a.com', TODAY + 8 * HOUR, 1)],
    });
    expect(result.comparison.direction).toBe('unavailable');
  });

  it('applies the report filters to both days', () => {
    const result = buildTodayAgainstYesterday({
      ...baseInput,
      filters: { siteKeys: ['a.com'], categoryIds: [], weekdays: [] },
      intervals: [span('a.com', TODAY + 8 * HOUR, 1), span('b.com', TODAY + 9 * HOUR, 2)],
    });
    expect(result.todayMilliseconds).toBe(HOUR);
  });
});
