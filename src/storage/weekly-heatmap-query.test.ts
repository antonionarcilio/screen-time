import { NO_REPORT_FILTERS } from '@/core/reporting/report-filters';
import type { WeeklyHeatmap } from '@/core/reporting/weekly-heatmap';
import { createFakeClock } from '@/testing/fake-clock';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addInterval } from './interval-repository';
import { queryWeeklyHeatmap, type WeeklyHeatmapQuery } from './weekly-heatmap-query';

const SAO_PAULO = 'America/Sao_Paulo';
const NEW_YORK = 'America/New_York';
const MINUTE = 60_000;

/** Sao Paulo is UTC-3 all year, so local wall-clock time maps with a fixed +3h. */
const local = (day: number, hour: number, minute = 0) => Date.UTC(2026, 2, day, hour + 3, minute);

const facebookRule = {
  id: 'rule-facebook',
  hostnamePattern: 'facebook.com',
  displayName: 'Facebook',
  categoryId: 'social',
};
const youtubeRule = { id: 'rule-youtube', hostnamePattern: 'youtube.com', displayName: 'YouTube' };
const categories = [{ id: 'social', name: 'Social', color: '#4f46e5' }];

// Local noon on Wednesday 2026-03-18: the current week is Sunday 15 to Saturday 21.
const clock = createFakeClock(local(18, 12));

type Intervals = { hostname: string; startedAt: number; endedAt: number }[];

async function seeded(intervals: Intervals) {
  const database = createMemoryScreenTimeDatabase();
  for (const interval of intervals) await addInterval(database, interval);
  return database;
}

function heatmapFor(database: WeeklyHeatmapQuery['database'], overrides = {}) {
  return queryWeeklyHeatmap({
    database,
    rules: [facebookRule, youtubeRule],
    categories,
    timeZone: SAO_PAULO,
    openInterval: null,
    nowMilliseconds: clock.now(),
    ...overrides,
  });
}

/** Non-empty cells as "day hour" to minutes, so assertions read like the grid. */
const filledCells = (heatmap: WeeklyHeatmap) =>
  Object.fromEntries(
    heatmap.days.flatMap(({ day, cells }) =>
      cells
        .filter((cell) => cell.milliseconds > 0)
        .map((cell) => [
          `${day} ${String(cell.hour).padStart(2, '0')}`,
          cell.milliseconds / MINUTE,
        ]),
    ),
  );

const facebookAndYoutube: Intervals = [
  { hostname: 'facebook.com', startedAt: local(15, 9, 30), endedAt: local(15, 10, 30) },
  { hostname: 'youtube.com', startedAt: local(16, 23, 30), endedAt: local(17, 0, 30) },
  { hostname: 'm.facebook.com', startedAt: local(17, 9), endedAt: local(17, 9, 15) },
];

describe('weekly heatmap query: the matrix', () => {
  it('always has seven days of 24 cells, Sunday first, and no peak when empty', async () => {
    const heatmap = await heatmapFor(createMemoryScreenTimeDatabase());

    expect(heatmap.days.map((day) => day.day)).toEqual([
      '2026-03-15',
      '2026-03-16',
      '2026-03-17',
      '2026-03-18',
      '2026-03-19',
      '2026-03-20',
      '2026-03-21',
    ]);
    expect(heatmap.days.map((day) => day.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(heatmap.days.every((day) => day.cells.length === 24)).toBe(true);
    expect(heatmap).toMatchObject({ maxMilliseconds: 0, totalMilliseconds: 0, peak: null });
    expect(heatmap.days.flatMap((day) => day.cells).every((cell) => cell.level === 0)).toBe(true);
  });

  it('defaults to the week containing today and clips intervals at the week edges', async () => {
    const database = await seeded([
      { hostname: 'youtube.com', startedAt: local(14, 23, 30), endedAt: local(15, 0, 30) },
      { hostname: 'youtube.com', startedAt: local(21, 23, 30), endedAt: local(22, 0, 30) },
    ]);

    const heatmap = await heatmapFor(database);

    // Only the Sunday half of the first interval and the Saturday half of the second count.
    expect(filledCells(heatmap)).toEqual({ '2026-03-15 00': 30, '2026-03-21 23': 30 });
  });

  it('shows another week when it is given, whatever today is', async () => {
    const database = await seeded([
      { hostname: 'youtube.com', startedAt: local(10, 8), endedAt: local(10, 9) },
    ]);

    expect(filledCells(await heatmapFor(database))).toEqual({});
    expect(filledCells(await heatmapFor(database, { weekStart: '2026-03-08' }))).toEqual({
      '2026-03-10 08': 60,
    });
  });

  it('splits intervals at every local hour and at midnight', async () => {
    const heatmap = await heatmapFor(await seeded(facebookAndYoutube));

    expect(filledCells(heatmap)).toEqual({
      '2026-03-15 09': 30,
      '2026-03-15 10': 30,
      '2026-03-16 23': 30,
      '2026-03-17 00': 30,
      '2026-03-17 09': 15,
    });
    expect(heatmap.totalMilliseconds).toBe(135 * MINUTE);
  });

  it('counts the interval in progress up to now, and leaves future days empty', async () => {
    const openInterval = { hostname: 'youtube.com', startedAt: local(18, 11, 45) };

    const heatmap = await heatmapFor(createMemoryScreenTimeDatabase(), { openInterval });

    expect(filledCells(heatmap)).toEqual({ '2026-03-18 11': 15 });
    expect(heatmap.days.slice(4).every((day) => day.cells.every((cell) => cell.level === 0))).toBe(
      true,
    );
  });

  it('fills the end of a past week from an interval in progress that started in it', async () => {
    const openInterval = { hostname: 'youtube.com', startedAt: local(14, 23) };

    const pastWeek = await heatmapFor(createMemoryScreenTimeDatabase(), {
      openInterval,
      weekStart: '2026-03-08',
    });

    expect(filledCells(pastWeek)).toEqual({ '2026-03-14 23': 60 });
  });

  it('reads the weeks of several time zones from the same instants', async () => {
    const database = await seeded(facebookAndYoutube);

    const tokyo = await heatmapFor(database, { timeZone: 'Asia/Tokyo' });
    const kolkata = await heatmapFor(database, { timeZone: 'Asia/Kolkata' });

    // Sunday 09:30 in Sao Paulo is 21:30 in Tokyo the same day; Monday 23:30 is Tuesday 11:30.
    expect(filledCells(tokyo)).toEqual({
      '2026-03-15 21': 30,
      '2026-03-15 22': 30,
      '2026-03-17 11': 30,
      '2026-03-17 12': 30,
      '2026-03-17 21': 15,
    });
    // Kolkata is UTC+5:30: 09:30 in Sao Paulo (12:30Z) is 18:00 there, so it is cut at :00.
    expect(filledCells(kolkata)).toMatchObject({ '2026-03-15 18': 60 });
  });
});

describe('weekly heatmap query: daylight saving', () => {
  it('keeps 24 cells on the spring-forward day and leaves the skipped hour empty', async () => {
    // 01:30 EST to 04:00 EDT on Sunday 2026-03-08: 02:xx never happens.
    const database = await seeded([
      {
        hostname: 'youtube.com',
        startedAt: Date.UTC(2026, 2, 8, 6, 30),
        endedAt: Date.UTC(2026, 2, 8, 8, 0),
      },
    ]);

    const heatmap = await heatmapFor(database, { timeZone: NEW_YORK, weekStart: '2026-03-08' });

    expect(filledCells(heatmap)).toEqual({ '2026-03-08 01': 30, '2026-03-08 03': 60 });
    expect(heatmap.days[0]?.cells).toHaveLength(24);
  });

  it('sums the repeated hour of the fall-back day into its single cell', async () => {
    const database = await seeded([
      {
        hostname: 'youtube.com',
        startedAt: Date.UTC(2026, 10, 1, 5, 30),
        endedAt: Date.UTC(2026, 10, 1, 7, 30),
      },
    ]);

    const heatmap = await heatmapFor(database, { timeZone: NEW_YORK, weekStart: '2026-11-01' });

    expect(filledCells(heatmap)).toEqual({ '2026-11-01 01': 90, '2026-11-01 02': 30 });
    expect(heatmap.days[0]?.cells).toHaveLength(24);
    expect(heatmap.peak).toEqual({ day: '2026-11-01', hour: 1, milliseconds: 90 * MINUTE });
  });
});

describe('weekly heatmap query: filters and regrouping', () => {
  it('applies the site filter', async () => {
    const heatmap = await heatmapFor(await seeded(facebookAndYoutube), {
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['rule-facebook'] },
    });

    expect(filledCells(heatmap)).toEqual({
      '2026-03-15 09': 30,
      '2026-03-15 10': 30,
      '2026-03-17 09': 15,
    });
  });

  it('applies the category filter, including the uncategorized bucket', async () => {
    const database = await seeded(facebookAndYoutube);

    const social = await heatmapFor(database, {
      filters: { ...NO_REPORT_FILTERS, categoryIds: ['social'] },
    });
    const uncategorized = await heatmapFor(database, {
      filters: { ...NO_REPORT_FILTERS, categoryIds: [null] },
    });

    expect(social.totalMilliseconds).toBe(75 * MINUTE);
    expect(filledCells(uncategorized)).toEqual({ '2026-03-16 23': 30, '2026-03-17 00': 30 });
  });

  it('ignores the day-of-week filter', async () => {
    const database = await seeded(facebookAndYoutube);

    const withWeekdays = await heatmapFor(database, {
      filters: { ...NO_REPORT_FILTERS, weekdays: [1] },
    });

    expect(withWeekdays).toEqual(await heatmapFor(database));
  });

  it('regroups history after a rename or a category change', async () => {
    const database = await seeded(facebookAndYoutube);
    const renamed = { ...facebookRule, displayName: 'Meta Facebook' };
    const recategorized = { ...facebookRule, categoryId: undefined };

    const bySite = await heatmapFor(database, {
      rules: [renamed, youtubeRule],
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['rule-facebook'] },
    });
    const noLongerSocial = await heatmapFor(database, {
      rules: [recategorized, youtubeRule],
      filters: { ...NO_REPORT_FILTERS, categoryIds: ['social'] },
    });

    expect(bySite.totalMilliseconds).toBe(75 * MINUTE);
    expect(noLongerSocial.totalMilliseconds).toBe(0);
  });

  it('keeps the history of a removed rule under its raw hostname', async () => {
    const database = await seeded(facebookAndYoutube);

    const heatmap = await heatmapFor(database, {
      rules: [youtubeRule],
      filters: { ...NO_REPORT_FILTERS, siteKeys: ['facebook.com'] },
    });

    expect(filledCells(heatmap)).toEqual({ '2026-03-15 09': 30, '2026-03-15 10': 30 });
  });

  it('rejects an invalid weekday filter and a week that does not start on a Sunday', async () => {
    const database = createMemoryScreenTimeDatabase();

    await expect(
      heatmapFor(database, { filters: { ...NO_REPORT_FILTERS, weekdays: [9] } }),
    ).rejects.toThrow('Invalid weekday filter: got 9');
    await expect(heatmapFor(database, { weekStart: '2026-03-16' })).rejects.toThrow(
      'Invalid week start: got "2026-03-16"',
    );
  });
});

describe('weekly heatmap query: peak and intensity', () => {
  it('picks the largest cell as the peak', async () => {
    const heatmap = await heatmapFor(await seeded(facebookAndYoutube));

    expect(heatmap.peak).toEqual({ day: '2026-03-15', hour: 9, milliseconds: 30 * MINUTE });
    expect(heatmap.maxMilliseconds).toBe(30 * MINUTE);
  });

  it('lets the earliest cell win a tie, by day and then by hour', async () => {
    const database = await seeded([
      { hostname: 'youtube.com', startedAt: local(17, 9), endedAt: local(17, 10) },
      { hostname: 'youtube.com', startedAt: local(16, 14), endedAt: local(16, 15) },
      { hostname: 'youtube.com', startedAt: local(16, 10), endedAt: local(16, 11) },
    ]);

    const heatmap = await heatmapFor(database);

    expect(heatmap.peak).toEqual({ day: '2026-03-16', hour: 10, milliseconds: 60 * MINUTE });
  });

  it('shades in five levels scaled to the busiest cell, rounding up', async () => {
    const database = await seeded([
      { hostname: 'youtube.com', startedAt: local(15, 8), endedAt: local(15, 9) },
      { hostname: 'youtube.com', startedAt: local(15, 9, 10), endedAt: local(15, 9, 40) },
      { hostname: 'youtube.com', startedAt: local(15, 10), endedAt: local(15, 10, 12) },
      { hostname: 'youtube.com', startedAt: local(15, 11), endedAt: local(15, 11, 13) },
      { hostname: 'youtube.com', startedAt: local(15, 12), endedAt: local(15, 12, 1) },
    ]);

    const [sunday] = (await heatmapFor(database)).days;
    const levels = sunday?.cells.slice(7, 13).map((cell) => cell.level);

    // 60 min (busiest) is 5; 30 is 2.5 so 3; 12 is exactly 1; 13 tips into 2; 1 minute is still 1; none is 0.
    expect(levels).toEqual([0, 5, 3, 1, 2, 1]);
  });
});
