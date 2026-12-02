import { useMemo, useState, type ReactNode } from 'react';
import { formatClockDuration } from '@/core/reporting/format-duration';
import { resolveReportRange, type ReportRangeSelection } from '@/core/reporting/report-range';
import type { RangeReport, SiteOption } from '@/core/reporting/range-report';
import {
  hasActiveFilters,
  NO_REPORT_FILTERS,
  type ReportFilters,
} from '@/core/reporting/report-filters';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { openScreenTimeDatabase } from '@/storage/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { readyCategories, useCategories } from '@/ui/hooks/use-categories';
import { useMonitoringRules } from '@/ui/hooks/use-monitoring-rules';
import { CategoryTable } from './CategoryTable';
import { DailyChart } from './DailyChart';
import { ReportFilterBar } from './ReportFilterBar';
import { ShareChart } from './ShareChart';
import { toCategorySlices, toSiteSlices, type ShareSlice } from './share-slices';
import { OutsideListTotal } from './OutsideListTotal';
import { RangePicker } from './RangePicker';
import { SiteTable } from './SiteTable';
import { useOpenIntervalClock } from './use-open-interval-clock';
import { useRangeReport, type RangeReportState } from './use-range-report';
import { WeeklyHeatmapSection } from './WeeklyHeatmapSection';

interface ReportsSectionProps {
  /** Tests inject an in-memory database; the options page uses the real one. */
  database?: ScreenTimeDatabase;
  /** IANA time zone that defines the days; defaults to the browser's. */
  timeZone?: string;
}

function TitledSection(props: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2" aria-labelledby={props.id}>
      <h3 id={props.id} className="font-medium">
        {props.title}
      </h3>
      {props.children}
    </section>
  );
}

function ReportTotal({ totalMilliseconds }: { totalMilliseconds: number }) {
  return (
    <p>
      <span className="text-muted-foreground text-sm">{translate('reportsTotalLabel')}: </span>
      <strong className="tabular-nums">{formatClockDuration(totalMilliseconds)}</strong>
    </p>
  );
}

function ReportCharts({ report }: { report: RangeReport }) {
  return (
    <TitledSection id="reports-chart-title" title={translate('reportsChartTitle')}>
      <DailyChart days={report.days} />
    </TitledSection>
  );
}

function ShareSection(props: { id: string; title: string; slices: ShareSlice[]; total: number }) {
  return (
    <TitledSection id={props.id} title={props.title}>
      <ShareChart
        slices={props.slices}
        totalMilliseconds={props.total}
        accessibleName={props.title}
      />
    </TitledSection>
  );
}

function ReportShareCharts({ report }: { report: RangeReport }) {
  const total = report.totalMilliseconds;
  return (
    <>
      <ShareSection
        id="reports-site-share-title"
        title={translate('reportsSiteShareTitle')}
        slices={toSiteSlices(report.sites)}
        total={total}
      />
      <ShareSection
        id="reports-category-share-title"
        title={translate('reportsCategoryShareTitle')}
        slices={toCategorySlices(report.categories)}
        total={total}
      />
    </>
  );
}

function ReportContent({ report }: { report: RangeReport }) {
  return (
    <>
      <ReportTotal totalMilliseconds={report.totalMilliseconds} />
      <ReportCharts report={report} />
      <ReportShareCharts report={report} />
      <TitledSection id="reports-categories-title" title={translate('reportsCategoriesTitle')}>
        <CategoryTable
          categories={report.categories}
          totalMilliseconds={report.totalMilliseconds}
        />
      </TitledSection>
      <TitledSection id="reports-table-title" title={translate('reportsTableTitle')}>
        <SiteTable sites={report.sites} totalMilliseconds={report.totalMilliseconds} />
      </TitledSection>
    </>
  );
}

function ReportBody(props: { state: RangeReportState; filtersActive: boolean }) {
  const { state } = props;
  if (state.status === 'loading') return <p>{translate('reportsLoading')}</p>;
  if (state.status === 'failed') {
    return (
      <p role="alert" className="text-destructive text-sm">
        {translate('reportsLoadFailed', [state.detail])}
      </p>
    );
  }
  if (state.report.totalMilliseconds === 0) {
    const emptyMessage = props.filtersActive ? 'reportsEmptyFiltered' : 'reportsEmpty';
    return <p className="text-muted-foreground text-sm">{translate(emptyMessage)}</p>;
  }
  return <ReportContent report={state.report} />;
}

function useDefaultDatabase(injected: ScreenTimeDatabase | undefined): ScreenTimeDatabase {
  return useMemo(() => injected ?? openScreenTimeDatabase(), [injected]);
}

function useReportContext(props: ReportsSectionProps) {
  const database = useDefaultDatabase(props.database);
  const timeZone = props.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [selection, setSelection] = useState<ReportRangeSelection>({ kind: 'last7Days' });
  const [filters, setFilters] = useState<ReportFilters>(NO_REPORT_FILTERS);
  const rulesState = useMonitoringRules();
  const clock = useOpenIntervalClock();
  const range = resolveReportRange(selection, clock.nowMilliseconds, timeZone);
  const rules = useMemo(
    () => (rulesState.status === 'ready' ? rulesState.rules : []),
    [rulesState],
  );
  const categoriesState = useCategories();
  const categories = readyCategories(categoriesState);
  const state = useRangeReport({ database, rules, categories, filters, range, timeZone, clock });
  const loading = rulesState.status === 'loading' || categoriesState.status === 'loading';
  const selected = { selection, setSelection, filters, setFilters };
  return { ...selected, categories, range, state, loading, database, timeZone, rules, clock };
}

function readSiteOptions(state: RangeReportState): SiteOption[] {
  return state.status === 'ready' ? state.report.siteOptions : [];
}

type ReportContext = ReturnType<typeof useReportContext>;

function ReportControls({ context, state }: { context: ReportContext; state: RangeReportState }) {
  return (
    <>
      <RangePicker
        selection={context.selection}
        currentDays={context.range}
        onSelect={context.setSelection}
      />
      <ReportFilterBar
        filters={context.filters}
        onChange={context.setFilters}
        siteOptions={readSiteOptions(state)}
        categories={context.categories}
      />
    </>
  );
}

function heatmapProps(context: ReportContext) {
  const { database, rules, categories, filters, timeZone, clock } = context;
  return { database, rules, categories, filters, timeZone, clock };
}

/** Options page section: pick a date range and filters, see the weekly heatmap and time per day, category and site. */
export function ReportsSection(props: ReportsSectionProps) {
  const context = useReportContext(props);
  const state: RangeReportState = context.loading ? { status: 'loading' } : context.state;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate('reportsTitle')}</CardTitle>
        <CardDescription>{translate('reportsDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <ReportControls context={context} state={state} />
        {!context.loading && <WeeklyHeatmapSection {...heatmapProps(context)} />}
        {!context.loading && <OutsideListTotal database={context.database} range={context.range} />}
        <ReportBody state={state} filtersActive={hasActiveFilters(context.filters)} />
      </CardContent>
    </Card>
  );
}
