import type { RangeReport } from '@/core/reporting/range-report';
import { summarizeReport } from '@/core/reporting/report-summary';
import { toStackedDays } from '@/core/reporting/stacked-days';
import { translate } from '@/platform/translate';
import { translateReportDuration } from '@/ui/lib/translate-duration';
import { CategoryLegend } from './CategoryLegend';
import { describeWindow } from './report-window-text';
import { ReportCard } from './ReportCard';
import { ReportCardHeader } from './ReportCardHeader';
import type { ShareSlice } from './share-slices';
import { StackedDailyChart } from './StackedDailyChart';
import {
  toSelectionProps,
  type SelectionProps,
  type ToggleSelection,
} from './use-toggle-selection';

interface UsageByDayCardProps {
  report: RangeReport;
  selection: ToggleSelection;
  series: ShareSlice[];
  today: string;
  endsToday: boolean;
}

function PeriodTotal({ totalMilliseconds }: { totalMilliseconds: number }) {
  return (
    <p className="bg-muted flex shrink-0 gap-1.5 rounded-sm px-2.5 py-1 text-[11px]">
      <span className="text-muted-foreground">{translate('reportsChipTotalLabel')}</span>
      <strong className="text-xs font-semibold tabular-nums">
        {translateReportDuration(totalMilliseconds)}
      </strong>
    </p>
  );
}

function legendOf(series: ShareSlice[], selection: SelectionProps, average: number) {
  const averageLabel = `${translate('reportsDailyAverageLabel')} ${translateReportDuration(average)}`;
  return (
    <CategoryLegend
      series={series}
      {...selection}
      averageLabel={averageLabel}
      label={translate('reportsCategoryLegendLabel')}
    />
  );
}

function UsageHeader({ report, endsToday }: Pick<UsageByDayCardProps, 'report' | 'endsToday'>) {
  return (
    <ReportCardHeader
      id="reports-daily-title"
      title={translate('reportsDailyUsageTitle')}
      subtitle={translate('reportsDailyUsageSubtitle', [
        describeWindow(report.days.length, endsToday),
      ])}
      aside={<PeriodTotal totalMilliseconds={report.totalMilliseconds} />}
    />
  );
}

/**
 * "Usage per day": one bar per day stacked by category, today highlighted, the daily average as a
 * line, the period total in the corner and a legend that doubles as the linked selection.
 */
export function UsageByDayCard(props: UsageByDayCardProps) {
  const { report, series } = props;
  const selection = toSelectionProps(props.selection);
  const average = summarizeReport(report).averageMillisecondsPerDay;
  return (
    <ReportCard labelledBy="reports-daily-title" className="lg:col-span-2">
      <UsageHeader report={report} endsToday={props.endsToday} />
      <StackedDailyChart
        days={toStackedDays(report)}
        series={series}
        {...selection}
        averageMilliseconds={average}
        accessibleName={translate('reportsDailyUsageTitle')}
        today={props.today}
      />
      {legendOf(series, selection, average)}
    </ReportCard>
  );
}
