import { resolveReportRange } from '@/core/reporting/report-range';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addCategory, listCategories, removeCategory, updateCategory } from './category-repository';
import { addInterval } from './interval-repository';
import {
  addMonitoringRule,
  listMonitoringRules,
  updateMonitoringRule,
} from './monitoring-rule-repository';
import { queryRangeReport } from './range-report-query';

const SAO_PAULO = 'America/Sao_Paulo';
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 2, 15, 15, 0);
/** Sao Paulo is UTC-3 all year, so local wall-clock time maps with a fixed +3h. */
const localHour = (day: number, hour: number) => Date.UTC(2026, 2, day, hour + 3);

const facebookDraft = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };
const youtubeDraft = { hostnamePattern: 'youtube.com', displayName: 'YouTube', enabled: true };

/** Seeds 1h on facebook (a subdomain), 2h on youtube and 30 minutes on a hostname with no rule. */
async function seedHistory() {
  const database = createMemoryScreenTimeDatabase();
  const intervals = [
    { hostname: 'm.facebook.com', startedAt: localHour(10, 9), endedAt: localHour(10, 10) },
    { hostname: 'youtube.com', startedAt: localHour(12, 9), endedAt: localHour(12, 11) },
    {
      hostname: 'news.example.com',
      startedAt: localHour(14, 9),
      endedAt: localHour(14, 9) + HOUR / 2,
    },
  ];
  for (const interval of intervals) await addInterval(database, interval);
  return database;
}

async function categoryTotals(database: ReturnType<typeof createMemoryScreenTimeDatabase>) {
  const range = resolveReportRange({ kind: 'last30Days' }, NOW, SAO_PAULO);
  const report = await queryRangeReport({
    database,
    rules: await listMonitoringRules(),
    categories: await listCategories(),
    range,
    timeZone: SAO_PAULO,
    openInterval: null,
    nowMilliseconds: NOW,
  });
  return report.categories.map(({ name, totalMilliseconds }) => [name, totalMilliseconds]);
}

describe('report by category', () => {
  it('groups sites under their category and keeps the rest as an uncategorized bucket', async () => {
    const database = await seedHistory();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({ ...facebookDraft, categoryId: social.id });
    await addMonitoringRule(youtubeDraft);

    expect(await categoryTotals(database)).toEqual([
      [null, 2.5 * HOUR],
      ['Social', HOUR],
    ]);
  });

  it('regroups the whole history when a site is assigned to another category', async () => {
    const database = await seedHistory();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    const video = await addCategory({ name: 'Video', color: '#dc2626' });
    await addMonitoringRule({ ...facebookDraft, categoryId: social.id });
    const youtube = await addMonitoringRule({ ...youtubeDraft, categoryId: social.id });
    expect(await categoryTotals(database)).toEqual([
      ['Social', 3 * HOUR],
      [null, HOUR / 2],
    ]);

    await updateMonitoringRule(youtube.id, { ...youtubeDraft, categoryId: video.id });

    expect(await categoryTotals(database)).toEqual([
      ['Video', 2 * HOUR],
      ['Social', HOUR],
      [null, HOUR / 2],
    ]);
  });

  it('shows the new name for past time after a category is renamed and recolored', async () => {
    const database = await seedHistory();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({ ...facebookDraft, categoryId: social.id });

    await updateCategory(social.id, { name: 'Networks', color: '#00ff00' });

    const range = resolveReportRange({ kind: 'last30Days' }, NOW, SAO_PAULO);
    const report = await queryRangeReport({
      database,
      rules: await listMonitoringRules(),
      categories: await listCategories(),
      range,
      timeZone: SAO_PAULO,
      openInterval: null,
      nowMilliseconds: NOW,
    });
    expect(report.categories).toContainEqual({
      categoryId: social.id,
      name: 'Networks',
      color: '#00ff00',
      totalMilliseconds: HOUR,
    });
  });

  it('leaves the sites of a deleted category uncategorized', async () => {
    const database = await seedHistory();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({ ...facebookDraft, categoryId: social.id });
    await addMonitoringRule(youtubeDraft);

    await removeCategory(social.id);

    expect(await categoryTotals(database)).toEqual([[null, 3.5 * HOUR]]);
  });

  it('reads rules stored before categories existed as uncategorized', async () => {
    const database = await seedHistory();
    await addMonitoringRule(facebookDraft);

    expect(await categoryTotals(database)).toEqual([[null, 3.5 * HOUR]]);
  });
});
