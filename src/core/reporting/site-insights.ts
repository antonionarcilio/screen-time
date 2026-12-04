import type { RangeReport } from './range-report';

/** The share of the largest sites is only worth a sentence when more sites than these exist. */
export const TOP_SITES_FOR_CONCENTRATION = 3;

export interface TopSitesShare {
  siteCount: number;
  /** Whole percent of the report's total held by the largest `siteCount` sites. */
  percent: number;
}

export interface ReportInsights {
  /** Time on sites with no category (or whose category was deleted). */
  uncategorizedMilliseconds: number;
  topSitesShare: TopSitesShare | null;
}

function topSitesShareOf(report: RangeReport): TopSitesShare | null {
  if (report.sites.length <= TOP_SITES_FOR_CONCENTRATION || report.totalMilliseconds === 0) {
    return null;
  }
  const held = report.sites
    .slice(0, TOP_SITES_FOR_CONCENTRATION)
    .reduce((sum, site) => sum + site.totalMilliseconds, 0);
  return {
    siteCount: TOP_SITES_FOR_CONCENTRATION,
    percent: Math.round((held / report.totalMilliseconds) * 100),
  };
}

/**
 * The two sentences under the category and site cards, as numbers: the time still without a
 * category and how concentrated the time is on the three largest sites.
 *
 * @example summarizeInsights(report).topSitesShare // { siteCount: 3, percent: 56 }
 */
export function summarizeInsights(report: RangeReport): ReportInsights {
  const uncategorized = report.categories.find((category) => category.categoryId === null);
  return {
    uncategorizedMilliseconds: uncategorized?.totalMilliseconds ?? 0,
    topSitesShare: topSitesShareOf(report),
  };
}

/**
 * Sites with time in `report` that had none in `previous`. Zero when there is no previous
 * period, because "new" needs something to be new against.
 *
 * @example countNewSites(thisWeek, lastWeek) // 3
 */
export function countNewSites(report: RangeReport, previous: RangeReport | null): number {
  if (previous === null) return 0;
  const known = new Set(previous.sites.map((site) => site.siteKey));
  return report.sites.filter((site) => !known.has(site.siteKey)).length;
}
