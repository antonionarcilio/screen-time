import { formatClockDuration } from '@/core/reporting/format-duration';
import type { CategoryTotal, RangeReport } from '@/core/reporting/range-report';
import { summarizeReport } from '@/core/reporting/report-summary';
import { translate } from '@/platform/translate';
import { Stat } from '@/ui/components/Stat';

const VALUE_CLASSES = 'text-[26px] tabular-nums';

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card rounded-[10px] border p-5">
      <Stat label={label} value={value} valueClassName={VALUE_CLASSES} />
    </div>
  );
}

function categoryNameOf(category: CategoryTotal | null): string {
  if (category === null) return '—';
  return category.name ?? translate('categoryUncategorized');
}

/**
 * The headline figures of the range: total, daily average, sites with time and the largest
 * category. They come from the same filtered report as the charts, so they never disagree.
 */
export function ReportSummaryCards({ report }: { report: RangeReport }) {
  const summary = summarizeReport(report);
  const topCategoryName = categoryNameOf(summary.topCategory);
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <SummaryCard
        label={translate('reportsSummaryTotal')}
        value={formatClockDuration(report.totalMilliseconds)}
      />
      <SummaryCard
        label={translate('reportsSummaryAverage')}
        value={formatClockDuration(summary.averageMillisecondsPerDay)}
      />
      <SummaryCard label={translate('reportsSummarySites')} value={String(summary.siteCount)} />
      <SummaryCard label={translate('reportsSummaryTopCategory')} value={topCategoryName} />
    </div>
  );
}
