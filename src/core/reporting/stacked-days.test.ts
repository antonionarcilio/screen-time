import { buildRangeReport } from './range-report';
import { NO_REPORT_FILTERS } from './report-filters';
import { toStackedDays, UNCATEGORIZED_KEY } from './stacked-days';

const SAO_PAULO = 'America/Sao_Paulo';
const local = (day: number, hour: number, minute = 0) => Date.UTC(2026, 2, day, hour + 3, minute);
const range = { firstDay: '2026-03-14', lastDay: '2026-03-17' };
const rules = [
  {
    id: 'rule-social',
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    categoryId: 'cat-social',
  },
  { id: 'rule-news', hostnamePattern: 'news.com', displayName: 'News', categoryId: 'cat-news' },
];
const categories = [
  { id: 'cat-social', name: 'Social', color: '#111111' },
  { id: 'cat-news', name: 'News', color: '#222222' },
];
const hour = 3_600_000;

function report(filters = NO_REPORT_FILTERS) {
  return buildRangeReport({
    intervals: [
      { hostname: 'facebook.com', startedAt: local(15, 9), endedAt: local(15, 10) },
      { hostname: 'news.com', startedAt: local(15, 11), endedAt: local(15, 11, 30) },
      { hostname: 'youtube.com', startedAt: local(15, 12), endedAt: local(15, 12, 15) },
      { hostname: 'facebook.com', startedAt: local(16, 23, 30), endedAt: local(17, 0, 30) },
    ],
    rules,
    categories,
    range,
    timeZone: SAO_PAULO,
    filters,
  });
}

describe('toStackedDays', () => {
  it('lists every day of the range, empty ones included, split by category', () => {
    const stacked = toStackedDays(report());
    expect(stacked.map((entry) => entry.day)).toEqual([
      '2026-03-14',
      '2026-03-15',
      '2026-03-16',
      '2026-03-17',
    ]);
    expect(stacked[0]).toEqual({ day: '2026-03-14', totalMilliseconds: 0, byCategory: {} });
    expect(stacked[1]?.byCategory).toEqual({
      'cat-social': hour,
      'cat-news': hour / 2,
      [UNCATEGORIZED_KEY]: hour / 4,
    });
  });

  it('cuts an interval crossing midnight between the two days', () => {
    const stacked = toStackedDays(report());
    expect(stacked[2]?.byCategory).toEqual({ 'cat-social': hour / 2 });
    expect(stacked[3]?.byCategory).toEqual({ 'cat-social': hour / 2 });
  });

  it('adds up to the day totals and to the category totals of the report', () => {
    const built = report();
    const stacked = toStackedDays(built);
    for (const entry of stacked) {
      const sum = Object.values(entry.byCategory).reduce((total, value) => total + value, 0);
      expect(sum).toBe(entry.totalMilliseconds);
    }
    const social = stacked.reduce(
      (total, entry) => total + (entry.byCategory['cat-social'] ?? 0),
      0,
    );
    expect(social).toBe(
      built.categories.find((category) => category.categoryId === 'cat-social')?.totalMilliseconds,
    );
  });

  it('respects the report filters', () => {
    const filtered = report({ ...NO_REPORT_FILTERS, categoryIds: ['cat-news'] });
    const stacked = toStackedDays(filtered);
    expect(stacked[1]?.byCategory).toEqual({ 'cat-news': hour / 2 });
    expect(stacked[2]?.byCategory).toEqual({});
  });
});
