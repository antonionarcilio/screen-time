import { useMemo, useState } from 'react';
import { resolveReportRange, type ReportRangeSelection } from '@/core/reporting/report-range';
import type { RangeReport, SiteOption } from '@/core/reporting/range-report';
import {
  hasActiveFilters,
  NO_REPORT_FILTERS,
  type ReportFilters,
} from '@/core/reporting/report-filters';
import { ChartColumnIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { openScreenTimeDatabase } from '@/storage/database';
import { EmptyState } from '@/ui/components/EmptyState';
import { readyCategories, useCategories } from '@/ui/hooks/use-categories';
import { useMonitoringRules } from '@/ui/hooks/use-monitoring-rules';
import { AiPromptCard } from './AiPromptCard';
import { ReportFilterBar } from './ReportFilterBar';
import { OutsideListTotal } from './OutsideListTotal';
import { RangePicker } from './RangePicker';
import { ReportCharts } from './ReportCharts';
import { ReportSectionHeading } from './ReportSectionHeading';
import { ReportSummaryCards } from './ReportSummaryCards';
import { useOpenIntervalClock } from './use-open-interval-clock';
import { useRangeReport, type RangeReportState } from './use-range-report';
import { WeeklyHeatmapSection } from './WeeklyHeatmapSection';

interface ReportsSectionProps {
  /** Tests inject an in-memory database; the options page uses the real one. */
  database?: ScreenTimeDatabase;
  /** IANA time zone that defines the days; defaults to the browser's. */
  timeZone?: string;
}

function ReportEmptyState({ filtersActive }: { filtersActive: boolean }) {
  const kind = filtersActive ? 'Filtered' : '';
  return (
    <EmptyState
      icon={ChartColumnIcon}
      title={translate(`reportsEmpty${kind}Title`)}
      description={translate(`reportsEmpty${kind}`)}
      dashed
    />
  );
}

function WhereTheTimeGoes({ report }: { report: RangeReport }) {
  return (
    <>
      <ReportSectionHeading
        title={translate('reportsSectionWhereTitle')}
        description={translate('reportsSectionWhereDescription')}
      />
      <ReportCharts report={report} />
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
    return <ReportEmptyState filtersActive={props.filtersActive} />;
  }
  return <WhereTheTimeGoes report={state.report} />;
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
    <div className="flex flex-col gap-4">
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
    </div>
  );
}

function heatmapProps(context: ReportContext) {
  const { database, rules, categories, filters, timeZone, clock } = context;
  return { database, rules, categories, filters, timeZone, clock };
}

function WhenYouUseIt({ context }: { context: ReportContext }) {
  return (
    <>
      <ReportSectionHeading
        title={translate('reportsSectionWhenTitle')}
        description={translate('reportsSectionWhenDescription')}
      />
      <WeeklyHeatmapSection {...heatmapProps(context)} />
      <OutsideListTotal database={context.database} range={context.range} />
    </>
  );
}

function AiAnalysis({ context, state }: { context: ReportContext; state: RangeReportState }) {
  if (state.status !== 'ready') return null;
  const { database, rules, categories, filters, range, timeZone, clock } = context;
  const inputs = { database, rules, categories, filters, range, timeZone, clock };
  return <AiPromptCard inputs={inputs} report={state.report} />;
}

function SummaryRow({ state }: { state: RangeReportState }) {
  if (state.status !== 'ready' || state.report.totalMilliseconds === 0) return null;
  return <ReportSummaryCards report={state.report} />;
}

/** Options page section: pick a date range and filters, see the weekly heatmap and the linked charts of time per day by category and per site. */
export function ReportsSection(props: ReportsSectionProps) {
  const context = useReportContext(props);
  const state: RangeReportState = context.loading ? { status: 'loading' } : context.state;
  return (
    <div className="flex flex-col gap-6">
      <ReportControls context={context} state={state} />
      <SummaryRow state={state} />
      {!context.loading && <WhenYouUseIt context={context} />}
      <ReportBody state={state} filtersActive={hasActiveFilters(context.filters)} />
      <AiAnalysis context={context} state={state} />
    </div>
  );
}
