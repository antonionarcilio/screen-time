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
import { localDayOf } from '@/core/reporting/time-zone-days';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { AiPromptCard } from './AiPromptCard';
import { LimitAdherenceCard } from './LimitAdherenceCard';
import { SessionsCard } from './SessionsCard';
import { WeeklyComparisonCard } from './WeeklyComparisonCard';
import { useReportInsights, type ReportInsights } from './use-report-insights';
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

interface BodyProps {
  report: RangeReport;
  context: ReportContext;
  insights: ReportInsights | null;
}

function dayOf(context: ReportContext): string {
  return localDayOf(context.clock.nowMilliseconds, context.timeZone);
}

function WhereTheTimeGoes({ report, context }: BodyProps) {
  const today = dayOf(context);
  return (
    <>
      <ReportSectionHeading
        title={translate('reportsSectionWhereTitle')}
        description={translate('reportsSectionWhereDescription')}
      />
      <ReportCharts
        report={report}
        categories={context.categories}
        today={today}
        endsToday={context.range.lastDay === today}
      />
    </>
  );
}

interface EvolutionCardsProps {
  context: ReportContext;
  insights: ReportInsights;
}

function EvolutionCards({ context, insights }: EvolutionCardsProps) {
  const weeks = insights.comparison.weeklyReports;
  const [previousWeek, currentWeek] = [weeks.at(-2) ?? null, weeks.at(-1)];
  if (currentWeek === undefined) return null;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <WeeklyComparisonCard
        currentWeek={currentWeek}
        previousWeek={previousWeek}
        today={dayOf(context)}
      />
      <SessionsCard summary={insights.sessions} />
    </div>
  );
}

function EvolutionAndHabits({ context, insights }: BodyProps) {
  if (insights === null) return null;
  return (
    <>
      <ReportSectionHeading
        title={translate('reportsSectionEvolutionTitle')}
        description={translate('reportsSectionEvolutionDescription')}
      />
      <EvolutionCards context={context} insights={insights} />
    </>
  );
}

function LimitsSection({ insights }: { insights: ReportInsights | null }) {
  if (insights === null) return null;
  return (
    <>
      <ReportSectionHeading
        title={translate('reportsSectionLimitsTitle')}
        description={translate('reportsSectionLimitsDescription')}
      />
      <LimitAdherenceCard adherence={insights.adherence} />
    </>
  );
}

function FailedReport({ detail }: { detail: string }) {
  return (
    <p role="alert" className="text-destructive text-sm">
      {translate('reportsLoadFailed', [detail])}
    </p>
  );
}

function ReportBody(
  props: { state: RangeReportState; filtersActive: boolean } & Omit<BodyProps, 'report'>,
) {
  const { state } = props;
  if (state.status === 'loading') return <p>{translate('reportsLoading')}</p>;
  if (state.status === 'failed') return <FailedReport detail={state.detail} />;
  if (state.report.totalMilliseconds === 0) {
    return <ReportEmptyState filtersActive={props.filtersActive} />;
  }
  const bodyProps = { report: state.report, context: props.context, insights: props.insights };
  return (
    <>
      <WhereTheTimeGoes {...bodyProps} />
      <EvolutionAndHabits {...bodyProps} />
      <LimitsSection insights={props.insights} />
    </>
  );
}

function useDefaultDatabase(injected: ScreenTimeDatabase | undefined): ScreenTimeDatabase {
  return useMemo(() => injected ?? openScreenTimeDatabase(), [injected]);
}

function useRulesList(): { rules: MonitoringRule[]; loading: boolean } {
  const rulesState = useMonitoringRules();
  const rules = useMemo(
    () => (rulesState.status === 'ready' ? rulesState.rules : []),
    [rulesState],
  );
  return { rules, loading: rulesState.status === 'loading' };
}

function useReportContext(props: ReportsSectionProps) {
  const database = useDefaultDatabase(props.database);
  const timeZone = props.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [selection, setSelection] = useState<ReportRangeSelection>({ kind: 'last7Days' });
  const [filters, setFilters] = useState<ReportFilters>(NO_REPORT_FILTERS);
  const { rules, loading: rulesLoading } = useRulesList();
  const clock = useOpenIntervalClock();
  const range = resolveReportRange(selection, clock.nowMilliseconds, timeZone);
  const categoriesState = useCategories();
  const categories = readyCategories(categoriesState);
  const inputs = { database, rules, categories, filters, range, timeZone, clock };
  const state = useRangeReport(inputs);
  const loading = rulesLoading || categoriesState.status === 'loading';
  const selected = { selection, setSelection, filters, setFilters };
  return { ...selected, ...inputs, inputs, state, loading };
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

function AiAnalysis({ context, state, insights }: BodyProps0) {
  if (state.status !== 'ready') return null;
  return (
    <>
      <ReportSectionHeading
        title={translate('reportsSectionSummaryTitle')}
        description={translate('reportsSectionSummaryDescription')}
      />
      <AiPromptCard range={context.range} report={state.report} insights={insights} />
    </>
  );
}

interface BodyProps0 {
  context: ReportContext;
  state: RangeReportState;
  insights: ReportInsights | null;
}

function SummaryRow({ state, context, insights }: BodyProps0) {
  if (state.status !== 'ready' || state.report.totalMilliseconds === 0 || insights === null) {
    return null;
  }
  return <ReportSummaryCards report={state.report} range={context.range} insights={insights} />;
}

/** Options page section: pick a date range and filters, see the weekly heatmap, the linked charts, the weekly comparison, the sessions and the limit adherence. */
export function ReportsSection(props: ReportsSectionProps) {
  const context = useReportContext(props);
  const state: RangeReportState = context.loading ? { status: 'loading' } : context.state;
  const insights = useReportInsights(context.inputs);
  return (
    <div className="flex flex-col gap-6">
      <ReportControls context={context} state={state} />
      <SummaryRow state={state} context={context} insights={insights} />
      {!context.loading && <WhenYouUseIt context={context} />}
      <ReportBody
        state={state}
        filtersActive={hasActiveFilters(context.filters)}
        context={context}
        insights={insights}
      />
      <AiAnalysis context={context} state={state} insights={insights} />
    </div>
  );
}
