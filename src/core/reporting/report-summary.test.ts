import { summarizeReport } from './report-summary';
import type { RangeReport } from './range-report';

const day = (key: string, totalMilliseconds: number) => ({ day: key, totalMilliseconds });

function reportWith(overrides: Partial<RangeReport>): RangeReport {
  return {
    range: { firstDay: '2026-03-14', lastDay: '2026-03-17' },
    totalMilliseconds: 0,
    days: [],
    sites: [],
    categories: [],
    categoryDays: [],
    siteOptions: [],
    ...overrides,
  };
}

describe('summarizeReport', () => {
  it('averages the total over every day of the range, empty days included', () => {
    const summary = summarizeReport(
      reportWith({
        totalMilliseconds: 6_000,
        days: [day('2026-03-14', 6_000), day('2026-03-15', 0), day('2026-03-16', 0)],
      }),
    );
    expect(summary.averageMillisecondsPerDay).toBe(2_000);
  });

  it('has a zero average for a range without days', () => {
    expect(summarizeReport(reportWith({})).averageMillisecondsPerDay).toBe(0);
  });

  it('counts the sites with time and names the largest category', () => {
    const summary = summarizeReport(
      reportWith({
        sites: [
          { siteKey: 'a', displayName: 'A', categoryId: null, totalMilliseconds: 5 },
          { siteKey: 'b', displayName: 'B', categoryId: null, totalMilliseconds: 3 },
        ],
        categories: [
          { categoryId: 'work', name: 'Work', color: '#111111', totalMilliseconds: 6 },
          { categoryId: null, name: null, color: null, totalMilliseconds: 2 },
        ],
      }),
    );
    expect(summary.siteCount).toBe(2);
    expect(summary.topCategory?.name).toBe('Work');
  });

  it('has no top category when nothing was recorded', () => {
    expect(summarizeReport(reportWith({})).topCategory).toBeNull();
  });
});
