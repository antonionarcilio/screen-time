import type { RangeReport } from '@/core/reporting/range-report';
import { summarizeInsights } from '@/core/reporting/site-insights';
import { translate } from '@/platform/translate';
import { useSectionNavigation } from '@/ui/components/SectionNavigation';
import { translateReportDuration } from '@/ui/lib/translate-duration';
import { CategoryShareList } from './CategoryShareList';
import { InsightNote } from './InsightNote';
import { ReportCard } from './ReportCard';
import { ReportCardHeader } from './ReportCardHeader';
import type { ShareSlice } from './share-slices';
import { toSelectionProps, type ToggleSelection } from './use-toggle-selection';

interface CategoriesCardProps {
  report: RangeReport;
  selection: ToggleSelection;
  series: ShareSlice[];
}

function CountAside({ count }: { count: number }) {
  const text =
    count === 1
      ? translate('reportsCategoryCountOne')
      : translate('reportsCategoryCountMany', [String(count)]);
  return <p className="text-muted-foreground text-[11px]">{text}</p>;
}

function UncategorizedInsight({ milliseconds }: { milliseconds: number }) {
  const goToSection = useSectionNavigation();
  return (
    <InsightNote
      text={translate('reportsUncategorizedInsight', [translateReportDuration(milliseconds)])}
      action={
        <button
          type="button"
          className="text-category-deep self-start text-xs font-semibold"
          onClick={() => goToSection('monitored-sites')}
        >
          {translate('reportsCategorizeLink')}
        </button>
      }
    />
  );
}

function CategoryList({ report, selection, series }: CategoriesCardProps) {
  return (
    <CategoryShareList
      {...toSelectionProps(selection)}
      slices={series}
      totalMilliseconds={report.totalMilliseconds}
      clearLabel={translate('reportsClearSelection')}
    />
  );
}

/**
 * "Categories": each category with its time, share and bar (linked with the daily chart), and,
 * while some time has no category, a note that sends the user to Monitored sites to assign one.
 */
export function CategoriesCard({ report, selection, series }: CategoriesCardProps) {
  const { uncategorizedMilliseconds } = summarizeInsights(report);
  return (
    <ReportCard labelledBy="reports-category-share-title" className="lg:col-span-1">
      <ReportCardHeader
        id="reports-category-share-title"
        title={translate('reportsCategoriesTitle')}
        aside={<CountAside count={series.length} />}
      />
      <CategoryList report={report} selection={selection} series={series} />
      {uncategorizedMilliseconds > 0 && (
        <UncategorizedInsight milliseconds={uncategorizedMilliseconds} />
      )}
    </ReportCard>
  );
}
