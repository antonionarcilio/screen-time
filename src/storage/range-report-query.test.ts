import { addInterval } from './interval-repository';
import { queryRangeReport, type RangeReportQuery } from './range-report-query';
import { resolveReportRange, type ReportRangeSelection } from '@/core/reporting/report-range';
import { createFakeClock } from '@/testing/fake-clock';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';

const SAO_PAULO = 'America/Sao_Paulo';
const HOUR = 3_600_000;
const MINUTE = 60_000;

/** Sao Paulo is UTC-3 all year since 2019, so local wall-clock time maps with a fixed +3h. */
const saoPaulo = (month: number, day: number, hour: number, minute = 0) =>
  Date.UTC(2026, month - 1, day, hour + 3, minute);

const facebookRule = {
  id: 'rule-facebook',
  hostnamePattern: 'facebook.com',
  displayName: 'Facebook',
};

// Local noon on 2026-03-15.
const clock = createFakeClock(saoPaulo(3, 15, 12));

async function reportFor(
  selection: ReportRangeSelection,
  overrides: Partial<RangeReportQuery> & { database: RangeReportQuery['database'] },
) {
  const timeZone = overrides.timeZone ?? SAO_PAULO;
  const range = resolveReportRange(selection, clock.now(), timeZone);
  return queryRangeReport({
    rules: [facebookRule],
    range,
    timeZone,
    openInterval: null,
    nowMilliseconds: clock.now(),
    ...overrides,
  });
}

async function seeded(intervals: { hostname: string; startedAt: number; endedAt: number }[]) {
  const database = createMemoryScreenTimeDatabase();
  for (const interval of intervals) await addInterval(database, interval);
  return database;
}

describe('range report queries', () => {
  it('totals time per day and per site, grouping subdomains under their rule', async () => {
    const database = await seeded([
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 15, 9), endedAt: saoPaulo(3, 15, 10) },
      {
        hostname: 'm.facebook.com',
        startedAt: saoPaulo(3, 15, 10),
        endedAt: saoPaulo(3, 15, 10, 30),
      },
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 14, 20), endedAt: saoPaulo(3, 14, 21) },
    ]);

    const report = await reportFor({ kind: 'last7Days' }, { database });

    expect(report.totalMilliseconds).toBe(2.5 * HOUR);
    expect(report.sites).toEqual([
      {
        siteKey: 'rule-facebook',
        displayName: 'Facebook',
        categoryId: null,
        totalMilliseconds: 2.5 * HOUR,
      },
    ]);
    expect(report.days.at(-1)).toEqual({ day: '2026-03-15', totalMilliseconds: 1.5 * HOUR });
    expect(report.days.at(-2)).toEqual({ day: '2026-03-14', totalMilliseconds: HOUR });
    expect(report.days).toHaveLength(7);
  });

  it('splits an interval crossing local midnight between both days', async () => {
    const database = await seeded([
      {
        hostname: 'facebook.com',
        startedAt: saoPaulo(3, 14, 23, 30),
        endedAt: saoPaulo(3, 15, 0, 45),
      },
    ]);

    const report = await reportFor({ kind: 'last7Days' }, { database });

    expect(report.days.at(-2)).toEqual({ day: '2026-03-14', totalMilliseconds: 30 * MINUTE });
    expect(report.days.at(-1)).toEqual({ day: '2026-03-15', totalMilliseconds: 45 * MINUTE });
    expect(report.totalMilliseconds).toBe(75 * MINUTE);
  });

  it('clips an interval that starts before the range to the part inside it', async () => {
    const database = await seeded([
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 14, 23), endedAt: saoPaulo(3, 15, 1) },
    ]);

    const report = await reportFor({ kind: 'today' }, { database });

    expect(report.totalMilliseconds).toBe(HOUR);
    expect(report.days).toEqual([{ day: '2026-03-15', totalMilliseconds: HOUR }]);
  });

  it('assigns the same instants to different days in different time zones', async () => {
    const database = await seeded([
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 15, 22), endedAt: saoPaulo(3, 15, 23) },
    ]);
    const tokyoNow = Date.UTC(2026, 2, 16, 3, 0);
    const range = resolveReportRange({ kind: 'last7Days' }, tokyoNow, 'Asia/Tokyo');

    const report = await queryRangeReport({
      database,
      rules: [facebookRule],
      range,
      timeZone: 'Asia/Tokyo',
      openInterval: null,
      nowMilliseconds: tokyoNow,
    });

    // 22:00 in Sao Paulo is already the 16th in Tokyo.
    expect(report.days.at(-1)).toEqual({ day: '2026-03-16', totalMilliseconds: HOUR });
  });

  it('counts a 23 hour daylight saving day as 23 hours', async () => {
    const database = await seeded([
      {
        hostname: 'facebook.com',
        startedAt: Date.UTC(2026, 2, 8, 5, 0), // 2026-03-08 00:00 EST
        endedAt: Date.UTC(2026, 2, 9, 4, 0), // 2026-03-09 00:00 EDT
      },
    ]);
    const range = { firstDay: '2026-03-08', lastDay: '2026-03-09' };

    const report = await queryRangeReport({
      database,
      rules: [],
      range,
      timeZone: 'America/New_York',
      openInterval: null,
      nowMilliseconds: clock.now(),
    });

    expect(report.days).toEqual([
      { day: '2026-03-08', totalMilliseconds: 23 * HOUR },
      { day: '2026-03-09', totalMilliseconds: 0 },
    ]);
  });

  it('resolves yesterday, this month and a custom range', async () => {
    const database = await seeded([
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 14, 10), endedAt: saoPaulo(3, 14, 11) },
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 1, 10), endedAt: saoPaulo(3, 1, 12) },
      { hostname: 'facebook.com', startedAt: saoPaulo(2, 20, 10), endedAt: saoPaulo(2, 20, 13) },
    ]);

    const yesterday = await reportFor({ kind: 'yesterday' }, { database });
    const thisMonth = await reportFor({ kind: 'thisMonth' }, { database });
    const last30Days = await reportFor({ kind: 'last30Days' }, { database });
    const custom = await reportFor(
      { kind: 'custom', firstDay: '2026-02-19', lastDay: '2026-02-21' },
      { database },
    );

    expect(yesterday.totalMilliseconds).toBe(HOUR);
    expect(thisMonth.totalMilliseconds).toBe(3 * HOUR);
    expect(last30Days.totalMilliseconds).toBe(6 * HOUR);
    expect(custom.totalMilliseconds).toBe(3 * HOUR);
    expect(custom.days).toHaveLength(3);
  });

  it('shows the new display name for past data after the rule is renamed', async () => {
    const database = await seeded([
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 15, 9), endedAt: saoPaulo(3, 15, 10) },
    ]);

    const before = await reportFor({ kind: 'today' }, { database });
    const after = await reportFor(
      { kind: 'today' },
      { database, rules: [{ ...facebookRule, displayName: 'Meta Facebook' }] },
    );

    expect(before.sites.map((site) => site.displayName)).toEqual(['Facebook']);
    expect(after.sites.map((site) => site.displayName)).toEqual(['Meta Facebook']);
    expect(after.totalMilliseconds).toBe(before.totalMilliseconds);
  });

  it('keeps time under the raw hostname once the rule is removed', async () => {
    const database = await seeded([
      { hostname: 'm.facebook.com', startedAt: saoPaulo(3, 15, 9), endedAt: saoPaulo(3, 15, 10) },
    ]);

    const report = await reportFor({ kind: 'today' }, { database, rules: [] });

    expect(report.sites).toEqual([
      {
        siteKey: 'm.facebook.com',
        displayName: 'm.facebook.com',
        categoryId: null,
        totalMilliseconds: HOUR,
      },
    ]);
  });

  it('keeps the display name of a disabled rule for its history', async () => {
    const database = await seeded([
      { hostname: 'facebook.com', startedAt: saoPaulo(3, 15, 9), endedAt: saoPaulo(3, 15, 10) },
    ]);

    const report = await reportFor(
      { kind: 'today' },
      { database, rules: [{ ...facebookRule, enabled: false } as typeof facebookRule] },
    );

    expect(report.sites.map((site) => site.displayName)).toEqual(['Facebook']);
  });

  it('includes the interval in progress up to now when the range has today', async () => {
    const database = await seeded([]);
    const openInterval = { hostname: 'facebook.com', startedAt: saoPaulo(3, 15, 11, 30) };

    const today = await reportFor({ kind: 'today' }, { database, openInterval });
    const yesterday = await reportFor({ kind: 'yesterday' }, { database, openInterval });

    expect(today.totalMilliseconds).toBe(30 * MINUTE);
    expect(yesterday.totalMilliseconds).toBe(0);
  });

  it('returns zeros and no sites for a range without data', async () => {
    const database = await seeded([
      { hostname: 'facebook.com', startedAt: saoPaulo(1, 5, 9), endedAt: saoPaulo(1, 5, 10) },
    ]);

    const report = await reportFor({ kind: 'last7Days' }, { database });

    expect(report.totalMilliseconds).toBe(0);
    expect(report.sites).toEqual([]);
    expect(report.days).toHaveLength(7);
  });
});
