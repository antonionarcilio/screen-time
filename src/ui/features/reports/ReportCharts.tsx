import type { ReactNode } from 'react';
import { formatClockDuration } from '@/core/reporting/format-duration';
import type { RangeReport } from '@/core/reporting/range-report';
import { toStackedDays } from '@/core/reporting/stacked-days';
import { translate } from '@/platform/translate';
import { CategoryLegend } from './CategoryLegend';
import { CategoryShareList } from './CategoryShareList';
import { ShareChart } from './ShareChart';
import { toCategorySlices, toSiteSlices, type ShareSlice } from './share-slices';
import { StackedDailyChart } from './StackedDailyChart';
import { TotalsBarChart } from './TotalsBarChart';
import { toSiteRows } from './totals-rows';
import { toSelectionProps, useToggleSelection, type ToggleSelection } from './use-toggle-selection';

interface ChartCardProps {
  id: string;
  title: string;
  /** Short text at the right of the title, e.g. the period total. */
  aside?: ReactNode;
  /** Grid column span at `lg` and above, as a Tailwind class. */
  span: 'lg:col-span-8' | 'lg:col-span-4';
  children: ReactNode;
}

function ChartCard(props: ChartCardProps) {
  return (
    <section
      aria-labelledby={props.id}
      className={`flex min-w-0 flex-col gap-3 rounded-lg border p-4 ${props.span}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={props.id} className="font-medium">
          {props.title}
        </h3>
        {props.aside}
      </div>
      {props.children}
    </section>
  );
}

interface LinkedCardProps {
  report: RangeReport;
  selection: ToggleSelection;
}

const keysOf = (slices: readonly { key: string }[]) => slices.map((slice) => slice.key);

function PeriodTotal({ totalMilliseconds }: { totalMilliseconds: number }) {
  return (
    <p className="text-sm">
      <span className="text-muted-foreground">{translate('reportsTotalLabel')}: </span>
      <strong className="tabular-nums">{formatClockDuration(totalMilliseconds)}</strong>
    </p>
  );
}

function DailyCategoryBody(props: LinkedCardProps & { series: ShareSlice[]; title: string }) {
  const { report, selection, series } = props;
  const selectionProps = toSelectionProps(selection);
  return (
    <>
      <StackedDailyChart
        days={toStackedDays(report)}
        series={series}
        {...selectionProps}
        accessibleName={props.title}
      />
      <CategoryLegend
        series={series}
        {...selectionProps}
        label={translate('reportsCategoryLegendLabel')}
      />
    </>
  );
}

function DailyCategoryCard(props: LinkedCardProps & { series: ShareSlice[] }) {
  const title = translate('reportsDailyByCategoryTitle');
  return (
    <ChartCard
      id="reports-daily-title"
      title={title}
      aside={<PeriodTotal totalMilliseconds={props.report.totalMilliseconds} />}
      span="lg:col-span-8"
    >
      <DailyCategoryBody {...props} title={title} />
    </ChartCard>
  );
}

function CategoryListCard(props: LinkedCardProps & { series: ShareSlice[] }) {
  return (
    <ChartCard
      id="reports-category-share-title"
      title={translate('reportsCategoryShareTitle')}
      span="lg:col-span-4"
    >
      <CategoryShareList
        {...toSelectionProps(props.selection)}
        slices={props.series}
        totalMilliseconds={props.report.totalMilliseconds}
        clearLabel={translate('reportsClearSelection')}
      />
    </ChartCard>
  );
}

function SiteBarsCard({ report, selection }: LinkedCardProps) {
  return (
    <ChartCard id="reports-time-title" title={translate('reportsTableTitle')} span="lg:col-span-8">
      <TotalsBarChart
        rows={toSiteRows(report.sites)}
        totalMilliseconds={report.totalMilliseconds}
        accessibleName={translate('reportsTableTitle')}
        labelHeader={translate('reportsColumnSite')}
        selectedKey={selection.selectedKey}
        onToggle={selection.toggle}
      />
    </ChartCard>
  );
}

function SitePieCard({ report, selection }: LinkedCardProps) {
  return (
    <ChartCard
      id="reports-site-share-title"
      title={translate('reportsSiteShareTitle')}
      span="lg:col-span-4"
    >
      <ShareChart
        {...toSelectionProps(selection)}
        slices={toSiteSlices(report.sites)}
        totalMilliseconds={report.totalMilliseconds}
        accessibleName={translate('reportsSiteShareTitle')}
        clearLabel={translate('reportsClearSelection')}
      />
    </ChartCard>
  );
}

// Row 1: time per day stacked by category (8 columns) beside the category list (4 columns).
function CategoryRow({ report }: { report: RangeReport }) {
  const series = toCategorySlices(report.categories);
  const selection = useToggleSelection(keysOf(series));
  return (
    <>
      <DailyCategoryCard report={report} selection={selection} series={series} />
      <CategoryListCard report={report} selection={selection} series={series} />
    </>
  );
}

// Row 2: time per site as horizontal bars (8 columns) beside the site pie (4 columns).
function SiteRow({ report }: { report: RangeReport }) {
  const selection = useToggleSelection(keysOf(report.sites.map((site) => ({ key: site.siteKey }))));
  return (
    <>
      <SiteBarsCard report={report} selection={selection} />
      <SitePieCard report={report} selection={selection} />
    </>
  );
}

/**
 * The report's charts on a 12-column grid (one column below the `lg` breakpoint): per day by
 * category with the category list, then per site with the site pie. Each pair shares one
 * selection, kept here as view state.
 */
export function ReportCharts({ report }: { report: RangeReport }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <CategoryRow report={report} />
      <SiteRow report={report} />
    </div>
  );
}
