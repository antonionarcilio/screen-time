import type { RangeReport } from './range-report';
import { countNewSites, summarizeInsights } from './site-insights';

function reportOf(siteMinutes: number[], uncategorizedMinutes = 0): RangeReport {
  const sites = siteMinutes.map((minutes, index) => ({
    siteKey: `site-${index}`,
    displayName: `Site ${index}`,
    categoryId: null,
    totalMilliseconds: minutes * 60_000,
  }));
  return {
    range: { firstDay: '2026-03-01', lastDay: '2026-03-07' },
    totalMilliseconds: siteMinutes.reduce((sum, minutes) => sum + minutes, 0) * 60_000,
    days: [],
    sites,
    categories: [
      {
        categoryId: null,
        name: null,
        color: null,
        totalMilliseconds: uncategorizedMinutes * 60_000,
      },
    ],
    categoryDays: [],
    siteOptions: [],
  };
}

describe('summarizeInsights', () => {
  it('reports how much of the total the three largest sites hold', () => {
    const insights = summarizeInsights(reportOf([50, 20, 10, 10, 10]));
    expect(insights.topSitesShare).toEqual({ siteCount: 3, percent: 80 });
  });

  it('has no concentration to report with three sites or fewer', () => {
    expect(summarizeInsights(reportOf([50, 30, 20])).topSitesShare).toBeNull();
  });

  it('measures the time without a category', () => {
    expect(summarizeInsights(reportOf([60], 15)).uncategorizedMilliseconds).toBe(15 * 60_000);
  });

  it('measures zero time without a category when every site has one', () => {
    const report = { ...reportOf([60]), categories: [] };
    expect(summarizeInsights(report).uncategorizedMilliseconds).toBe(0);
  });
});

describe('countNewSites', () => {
  it('counts the sites that had no time in the previous period', () => {
    expect(countNewSites(reportOf([10, 10, 10]), reportOf([10]))).toBe(2);
  });

  it('counts none without a previous period to tell what is new', () => {
    expect(countNewSites(reportOf([10, 10]), null)).toBe(0);
  });
});
