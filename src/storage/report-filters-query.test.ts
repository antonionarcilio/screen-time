import type { ReportFilters } from '@/core/reporting/report-filters';
import { NO_REPORT_FILTERS } from '@/core/reporting/report-filters';
import { resolveReportRange, type ReportRangeSelection } from '@/core/reporting/report-range';
import { createFakeClock } from '@/testing/fake-clock';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addInterval } from './interval-repository';
import { queryRangeReport, type RangeReportQuery } from './range-report-query';

const SAO_PAULO = 'America/Sao_Paulo';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Sao Paulo is UTC-3 all year, so local wall-clock time maps with a fixed +3h. */
const local = (day: number, hour: number, minute = 0) => Date.UTC(2026, 2, day, hour + 3, minute);

const rules = [
  {
    id: 'rule-facebook',
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    categoryId: 'social',
  },
  { id: 'rule-youtube', hostnamePattern: 'youtube.com', displayName: 'YouTube' },
];
const categories = [{ id: 'social', name: 'Social', color: '#4f46e5' }];

// Local noon on Friday 2026-03-20.
const clock = createFakeClock(local(20, 12));

/**
 * Sunday 15: facebook 09:30-10:30. Monday 16: youtube 23:30 to Tuesday 17 00:30 (crosses
 * midnight). Tuesday 17: m.facebook.com 09:00-09:15.
 */
async function seedWeek() {
  const database = createMemoryScreenTimeDatabase();
  await addInterval(database, {
    hostname: 'facebook.com',
    startedAt: local(15, 9, 30),
    endedAt: local(15, 10, 30),
  });
  await addInterval(database, {
    hostname: 'youtube.com',
    startedAt: local(16, 23, 30),
    endedAt: local(17, 0, 30),
  });
  await addInterval(database, {
    hostname: 'm.facebook.com',
    startedAt: local(17, 9),
    endedAt: local(17, 9, 15),
  });
  return database;
}

async function reportFor(
  database: RangeReportQuery['database'],
  options: {
    filters?: ReportFilters;
    selection?: ReportRangeSelection;
    timeZone?: string;
  } & Partial<RangeReportQuery> = {},
) {
  const {
    filters,
    selection = { kind: 'last30Days' },
    timeZone = SAO_PAULO,
    ...overrides
  } = options;
  return queryRangeReport({
    database,
    rules,
    categories,
    filters,
    range: resolveReportRange(selection, clock.now(), timeZone),
    timeZone,
    openInterval: null,
    nowMilliseconds: clock.now(),
    ...overrides,
  });
}

const nonZeroHours = (report: Awaited<ReturnType<typeof reportFor>>) =>
  Object.fromEntries(
    report.hours
      .filter((entry) => entry.totalMilliseconds > 0)
      .map((entry) => [entry.hour, entry.totalMilliseconds / MINUTE]),
  );
const nonZeroWeekdays = (report: Awaited<ReturnType<typeof reportFor>>) =>
  Object.fromEntries(
    report.weekdays
      .filter((entry) => entry.totalMilliseconds > 0)
      .map((entry) => [entry.weekday, entry.totalMilliseconds / MINUTE]),
  );

describe('time by hour of day and day of week', () => {
  it('always reports 24 hours and 7 weekdays, empty ones at zero', async () => {
    const report = await reportFor(createMemoryScreenTimeDatabase());

    expect(report.hours.map((entry) => entry.hour)).toEqual([...Array(24).keys()]);
    expect(report.weekdays.map((entry) => entry.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(report.totalMilliseconds).toBe(0);
  });

  it('splits intervals across hour and midnight boundaries into local hours and weekdays', async () => {
    const report = await reportFor(await seedWeek());

    expect(nonZeroHours(report)).toEqual({ 0: 30, 9: 45, 10: 30, 23: 30 });
    // Sunday 60, Monday 30 (before midnight), Tuesday 30 (after midnight) + 15.
    expect(nonZeroWeekdays(report)).toEqual({ 0: 60, 1: 30, 2: 45 });
    expect(report.totalMilliseconds).toBe(2.25 * HOUR);
  });

  it('assigns the same instants to other hours and weekdays in another time zone', async () => {
    const report = await reportFor(await seedWeek(), { timeZone: 'Asia/Tokyo' });

    // Sunday 09:30 in Sao Paulo is 21:30 in Tokyo the same day; Monday 23:30 is Tuesday 11:30.
    expect(nonZeroHours(report)).toEqual({ 11: 30, 12: 30, 21: 45, 22: 30 });
    expect(nonZeroWeekdays(report)).toEqual({ 0: 60, 2: 75 });
  });

  it('counts the repeated hour of a daylight saving fall-back twice', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: Date.UTC(2026, 10, 1, 5, 30),
      endedAt: Date.UTC(2026, 10, 1, 7, 30),
    });

    const report = await reportFor(database, {
      timeZone: 'America/New_York',
      range: { firstDay: '2026-11-01', lastDay: '2026-11-01' },
    });

    expect(nonZeroHours(report)).toEqual({ 1: 90, 2: 30 });
    expect(nonZeroWeekdays(report)).toEqual({ 0: 120 });
  });

  it('includes the interval in progress when the range includes today', async () => {
    const database = createMemoryScreenTimeDatabase();
    const openInterval = { hostname: 'youtube.com', startedAt: local(20, 11, 45) };

    const today = await reportFor(database, { selection: { kind: 'today' }, openInterval });
    const yesterday = await reportFor(database, { selection: { kind: 'yesterday' }, openInterval });

    expect(nonZeroHours(today)).toEqual({ 11: 15 });
    expect(nonZeroWeekdays(today)).toEqual({ 5: 15 });
    expect(yesterday.totalMilliseconds).toBe(0);
  });
});

describe('report filters', () => {
  it('filters by site, and every view respects it', async () => {
    const report = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['rule-facebook'] },
    });

    expect(report.totalMilliseconds).toBe(1.25 * HOUR);
    expect(report.sites.map((site) => site.siteKey)).toEqual(['rule-facebook']);
    expect(report.categories.map((category) => category.name)).toEqual(['Social']);
    expect(nonZeroHours(report)).toEqual({ 9: 45, 10: 30 });
    expect(nonZeroWeekdays(report)).toEqual({ 0: 60, 2: 15 });
  });

  it('filters by category, including the uncategorized bucket', async () => {
    const social = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, categoryIds: ['social'] },
    });
    const uncategorized = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, categoryIds: [null] },
    });

    expect(social.totalMilliseconds).toBe(1.25 * HOUR);
    expect(uncategorized.sites.map((site) => site.siteKey)).toEqual(['rule-youtube']);
    expect(nonZeroHours(uncategorized)).toEqual({ 0: 30, 23: 30 });
  });

  it('filters by day of the week, cutting an interval at midnight between a kept and a dropped day', async () => {
    const monday = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, weekdays: [1] },
    });
    const sundayAndTuesday = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, weekdays: [0, 2] },
    });

    expect(monday.totalMilliseconds).toBe(30 * MINUTE);
    expect(nonZeroHours(monday)).toEqual({ 23: 30 });
    expect(sundayAndTuesday.totalMilliseconds).toBe(1.75 * HOUR);
    expect(monday.days.filter((day) => day.totalMilliseconds > 0)).toEqual([
      { day: '2026-03-16', totalMilliseconds: 30 * MINUTE },
    ]);
  });

  it('combines site, category, weekday and date range', async () => {
    const combined = await reportFor(await seedWeek(), {
      filters: { siteKeys: ['rule-facebook'], categoryIds: ['social'], weekdays: [2] },
    });
    const outsideRange = await reportFor(await seedWeek(), {
      selection: { kind: 'custom', firstDay: '2026-03-16', lastDay: '2026-03-16' },
    });
    const noOverlap = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['rule-youtube'], categoryIds: ['social'] },
    });

    expect(nonZeroHours(combined)).toEqual({ 9: 15 });
    expect(outsideRange.totalMilliseconds).toBe(30 * MINUTE);
    expect(noOverlap.totalMilliseconds).toBe(0);
  });

  it('keeps offering every site in the range as an option, whatever is filtered', async () => {
    const report = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['rule-facebook'], weekdays: [1] },
    });

    expect(report.totalMilliseconds).toBe(0);
    expect(report.siteOptions).toEqual([
      { siteKey: 'rule-facebook', displayName: 'Facebook' },
      { siteKey: 'rule-youtube', displayName: 'YouTube' },
    ]);
  });

  it('keeps a selected site listed even when it has no time in the range', async () => {
    const report = await reportFor(createMemoryScreenTimeDatabase(), {
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['rule-facebook'] },
    });

    expect(report.siteOptions).toEqual([{ siteKey: 'rule-facebook', displayName: 'Facebook' }]);
  });

  it('rejects an invalid weekday filter', async () => {
    await expect(
      reportFor(createMemoryScreenTimeDatabase(), {
        filters: { ...NO_REPORT_FILTERS, weekdays: [9] },
      }),
    ).rejects.toThrow('Invalid weekday filter: got 9');
  });
});
