import type { RangeReport, ReportingCategory } from '@/core/reporting/range-report';
import { CategoriesCard } from './CategoriesCard';
import { SiteShareCard } from './SiteShareCard';
import { SitesRankingCard } from './SitesRankingCard';
import { toCategorySlices } from './share-slices';
import { UsageByDayCard } from './UsageByDayCard';
import { useToggleSelection } from './use-toggle-selection';

const keysOf = (slices: readonly { key: string }[]) => slices.map((slice) => slice.key);

interface ReportChartsProps {
  report: RangeReport;
  categories: readonly ReportingCategory[];
  /** Local day key of today, for the highlight on the daily chart. */
  today: string;
  /** True when the range ends today: the subtitles then say "in the last N days". */
  endsToday: boolean;
}

// Row 1: time per day stacked by category (2 columns) beside the category list (1 column).
function CategoryRow({ report, today, endsToday }: ReportChartsProps) {
  const series = toCategorySlices(report.categories);
  const selection = useToggleSelection(keysOf(series));
  return (
    <>
      <UsageByDayCard
        report={report}
        selection={selection}
        series={series}
        today={today}
        endsToday={endsToday}
      />
      <CategoriesCard report={report} selection={selection} series={series} />
    </>
  );
}

// Row 2: time per site as a ranking (2 columns) beside the site share (1 column).
function SiteRow({ report, categories, endsToday }: ReportChartsProps) {
  const selection = useToggleSelection(keysOf(report.sites.map((site) => ({ key: site.siteKey }))));
  return (
    <>
      <SitesRankingCard
        report={report}
        categories={categories}
        selection={selection}
        endsToday={endsToday}
      />
      <SiteShareCard report={report} selection={selection} />
    </>
  );
}

/**
 * The report's charts on a 3-column grid (one column below the `lg` breakpoint): per day by
 * category with the category list, then per site with the site share. Each pair shares one
 * selection, kept here as view state.
 */
export function ReportCharts(props: ReportChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <CategoryRow {...props} />
      <SiteRow {...props} />
    </div>
  );
}
