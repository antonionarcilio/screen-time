import type { RangeReport } from './range-report';
import { reportToCsv, reportToJson } from './report-export';

const report: RangeReport = {
  range: { firstDay: '2026-03-09', lastDay: '2026-03-10' },
  totalMilliseconds: 5_400_000,
  days: [
    { day: '2026-03-09', totalMilliseconds: 3_600_000 },
    { day: '2026-03-10', totalMilliseconds: 1_800_000 },
  ],
  sites: [
    {
      siteKey: 'rule-1',
      displayName: 'Face, "book"',
      categoryId: 'work',
      totalMilliseconds: 5_400_000,
    },
  ],
  categories: [
    { categoryId: 'work', name: 'Work', color: '#111111', totalMilliseconds: 3_000_000 },
    { categoryId: null, name: null, color: null, totalMilliseconds: 2_400_000 },
  ],
  categoryDays: [],
  siteOptions: [],
};

describe('reportToCsv', () => {
  it('lists days, sites and categories with their seconds, quoting what needs it', () => {
    expect(reportToCsv(report, 'Uncategorized').split('\n')).toEqual([
      'section,name,seconds',
      'day,2026-03-09,3600',
      'day,2026-03-10,1800',
      'site,"Face, ""book""",5400',
      'category,Work,3000',
      'category,Uncategorized,2400',
    ]);
  });
});

describe('reportToJson', () => {
  it('carries the range, the total and the same three lists, in seconds', () => {
    const parsed = JSON.parse(reportToJson(report, 'Uncategorized'));
    expect(parsed.range).toEqual({ firstDay: '2026-03-09', lastDay: '2026-03-10' });
    expect(parsed.totalSeconds).toBe(5400);
    expect(parsed.sites).toEqual([{ name: 'Face, "book"', seconds: 5400 }]);
    expect(parsed.categories[1]).toEqual({ name: 'Uncategorized', seconds: 2400 });
  });
});
