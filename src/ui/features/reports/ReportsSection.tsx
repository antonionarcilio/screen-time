import { useMemo, useState, type ReactNode } from 'react';
import { translateDuration } from '@/ui/lib/translate-duration';
import { resolveReportRange, type ReportRangeSelection } from '@/core/reporting/report-range';
import type { RangeReport } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { openScreenTimeDatabase } from '@/storage/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { readyCategories, useCategories } from '@/ui/hooks/use-categories';
import { useMonitoringRules } from '@/ui/hooks/use-monitoring-rules';
import { CategoryTable } from './CategoryTable';
import { DailyChart } from './DailyChart';
import { RangePicker } from './RangePicker';
import { SiteTable } from './SiteTable';
import { useOpenIntervalClock } from './use-open-interval-clock';
import { useRangeReport, type RangeReportState } from './use-range-report';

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
      <strong>{translateDuration(totalMilliseconds)}</strong>
    </p>
  );
}

function ReportContent({ report }: { report: RangeReport }) {
  return (
    <>
      <ReportTotal totalMilliseconds={report.totalMilliseconds} />
      <TitledSection id="reports-chart-title" title={translate('reportsChartTitle')}>
        <DailyChart days={report.days} />
      </TitledSection>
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

function ReportBody({ state }: { state: RangeReportState }) {
  if (state.status === 'loading') return <p>{translate('reportsLoading')}</p>;
  if (state.status === 'failed') {
    return (
      <p role="alert" className="text-destructive text-sm">
        {translate('reportsLoadFailed', [state.detail])}
      </p>
    );
  }
  if (state.report.totalMilliseconds === 0) {
    return <p className="text-muted-foreground text-sm">{translate('reportsEmpty')}</p>;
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
  const rulesState = useMonitoringRules();
  const clock = useOpenIntervalClock();
  const range = resolveReportRange(selection, clock.nowMilliseconds, timeZone);
  const rules = useMemo(
    () => (rulesState.status === 'ready' ? rulesState.rules : []),
    [rulesState],
  );
  const categoriesState = useCategories();
  const categories = readyCategories(categoriesState);
  const state = useRangeReport({ database, rules, categories, range, timeZone, clock });
  const loading = rulesState.status === 'loading' || categoriesState.status === 'loading';
  return { selection, setSelection, range, state, rulesLoading: loading };
}

/** Options page section: pick a date range, see time per day (chart), per category and per site (tables). */
export function ReportsSection(props: ReportsSectionProps) {
  const { selection, setSelection, range, state, rulesLoading } = useReportContext(props);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate('reportsTitle')}</CardTitle>
        <CardDescription>{translate('reportsDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <RangePicker selection={selection} currentDays={range} onSelect={setSelection} />
        <ReportBody state={rulesLoading ? { status: 'loading' } : state} />
      </CardContent>
    </Card>
  );
}
