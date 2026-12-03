import type { CategoryTotal, RangeReport } from './range-report';

export interface ReportSummary {
  /** Total divided by the days of the range; days without time count, so a quiet week averages lower. */
  averageMillisecondsPerDay: number;
  siteCount: number;
  /** The category with the most time (uncategorized time included), or null when there is none. */
  topCategory: CategoryTotal | null;
}

/**
 * The headline figures above the charts, derived from the same filtered report so they always
 * agree with what the charts show.
 *
 * @example summarizeReport(report).averageMillisecondsPerDay // 25_200_000 for 14 h over 2 days
 */
export function summarizeReport(
  report: Pick<RangeReport, 'totalMilliseconds' | 'days' | 'sites' | 'categories'>,
): ReportSummary {
  const dayCount = report.days.length;
  return {
    averageMillisecondsPerDay: dayCount === 0 ? 0 : report.totalMilliseconds / dayCount,
    siteCount: report.sites.length,
    topCategory: report.categories[0] ?? null,
  };
}
