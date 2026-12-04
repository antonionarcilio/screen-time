import { NO_REPORT_FILTERS } from './report-filters';
import { summarizeSessions, type SessionSummaryInput } from './session-summary';

const MINUTE = 60_000;
const DAY_START = Date.UTC(2026, 2, 9);

function sessionOf(hostname: string, startMinute: number, durationMinutes: number) {
  const startedAt = DAY_START + startMinute * MINUTE;
  return { hostname, startedAt, endedAt: startedAt + durationMinutes * MINUTE };
}

function inputWith(intervals: SessionSummaryInput['intervals']): SessionSummaryInput {
  return {
    intervals,
    rules: [],
    range: { firstDay: '2026-03-09', lastDay: '2026-03-09' },
    timeZone: 'UTC',
    filters: NO_REPORT_FILTERS,
  };
}

describe('summarizeSessions', () => {
  it('has nothing to summarise without sessions', () => {
    expect(summarizeSessions(inputWith([]))).toBeNull();
  });

  it('counts sessions and their total, average and longest length', () => {
    const summary = summarizeSessions(
      inputWith([sessionOf('a.com', 0, 2), sessionOf('a.com', 10, 10), sessionOf('b.com', 30, 60)]),
    );
    expect(summary).toMatchObject({
      sessionCount: 3,
      totalMilliseconds: 72 * MINUTE,
      averageMilliseconds: 24 * MINUTE,
      longestMilliseconds: 60 * MINUTE,
    });
  });

  it('splits sessions into short (up to 5 min), medium (up to 30 min) and long ones', () => {
    const summary = summarizeSessions(
      inputWith([sessionOf('a.com', 0, 5), sessionOf('a.com', 10, 30), sessionOf('a.com', 60, 31)]),
    );
    expect(summary?.short).toMatchObject({ count: 1, totalMilliseconds: 5 * MINUTE });
    expect(summary?.medium).toMatchObject({ count: 1, totalMilliseconds: 30 * MINUTE });
    expect(summary?.long).toMatchObject({ count: 1, averageMilliseconds: 31 * MINUTE });
  });

  it('counts the sessions under one minute', () => {
    const summary = summarizeSessions(
      inputWith([sessionOf('a.com', 0, 0.5), sessionOf('a.com', 5, 1), sessionOf('a.com', 9, 3)]),
    );
    expect(summary?.underOneMinuteCount).toBe(1);
  });

  it('keeps only the part of a session inside the range', () => {
    const crossing = {
      hostname: 'a.com',
      startedAt: DAY_START - 10 * MINUTE,
      endedAt: DAY_START + 5 * MINUTE,
    };
    expect(summarizeSessions(inputWith([crossing]))?.totalMilliseconds).toBe(5 * MINUTE);
  });

  it('respects the site filter', () => {
    const input = {
      ...inputWith([sessionOf('a.com', 0, 10), sessionOf('b.com', 20, 10)]),
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['a.com'] },
    };
    expect(summarizeSessions(input)?.sessionCount).toBe(1);
  });

  it('gives each group an average of zero when it is empty', () => {
    const summary = summarizeSessions(inputWith([sessionOf('a.com', 0, 10)]));
    expect(summary?.long).toEqual({ count: 0, totalMilliseconds: 0, averageMilliseconds: 0 });
  });
});
