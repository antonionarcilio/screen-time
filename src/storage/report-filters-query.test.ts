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

describe('report filters', () => {
  it('filters by site, and every view respects it', async () => {
    const report = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['rule-facebook'] },
    });

    expect(report.totalMilliseconds).toBe(1.25 * HOUR);
    expect(report.sites.map((site) => site.siteKey)).toEqual(['rule-facebook']);
    expect(report.categories.map((category) => category.name)).toEqual(['Social']);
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
    expect(uncategorized.totalMilliseconds).toBe(1 * HOUR);
  });

  it('filters by day of the week, cutting an interval at midnight between a kept and a dropped day', async () => {
    const monday = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, weekdays: [1] },
    });
    const sundayAndTuesday = await reportFor(await seedWeek(), {
      filters: { ...NO_REPORT_FILTERS, weekdays: [0, 2] },
    });

    expect(monday.totalMilliseconds).toBe(30 * MINUTE);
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

    expect(combined.totalMilliseconds).toBe(15 * MINUTE);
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
