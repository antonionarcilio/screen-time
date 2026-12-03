import type { ReportingCategory } from '@/core/reporting/range-report';
import type { ReportFilters } from '@/core/reporting/report-filters';
import type { WeeklyHeatmap } from '@/core/reporting/weekly-heatmap';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { describeHeatmapPeak } from './heatmap-labels';
import { HeatmapLegend } from './HeatmapLegend';
import type { OpenIntervalClock } from './use-open-interval-clock';
import { useWeeklyHeatmap, type WeeklyHeatmapState } from './use-weekly-heatmap';
import { useSelectedWeek } from './use-selected-week';
import { WeekSelector } from './WeekSelector';
import { WeeklyHeatmapGrid } from './WeeklyHeatmapGrid';

interface WeeklyHeatmapSectionProps {
  database: ScreenTimeDatabase;
  rules: readonly MonitoringRule[];
  categories: readonly ReportingCategory[];
  filters: ReportFilters;
  timeZone: string;
  clock: OpenIntervalClock;
}

function PeakLine({ heatmap }: { heatmap: WeeklyHeatmap }) {
  const text =
    heatmap.peak === null
      ? translate('reportsHeatmapEmptyWeek')
      : describeHeatmapPeak(heatmap.peak, heatmap.days);
  return <p className="text-[13px] font-medium">{text}</p>;
}

function HeatmapBody({ state }: { state: WeeklyHeatmapState }) {
  if (state.status === 'loading') return <p>{translate('reportsLoading')}</p>;
  if (state.status === 'failed') {
    return (
      <p role="alert" className="text-destructive text-sm">
        {translate('reportsLoadFailed', [state.detail])}
      </p>
    );
  }
  return (
    <>
      <PeakLine heatmap={state.heatmap} />
      <WeeklyHeatmapGrid heatmap={state.heatmap} />
      <HeatmapLegend />
    </>
  );
}

/**
 * The weekly heatmap block of the Reports page. Always shown, whatever the date range holds,
 * because the heatmap has its own week; it says which controls it obeys. It opens on the week
 * containing today and the selector moves it, while the site and category filters keep applying.
 */
export function WeeklyHeatmapSection(props: WeeklyHeatmapSectionProps) {
  const week = useSelectedWeek(props);
  const state = useWeeklyHeatmap({ ...props, weekStart: week.weekStart });
  return (
    <section
      className="bg-card flex flex-col gap-3.5 rounded-[10px] border p-5"
      aria-labelledby="reports-heatmap-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="reports-heatmap-title" className="text-[15px] font-semibold">
          {translate('reportsHeatmapTitle')}
        </h3>
        <WeekSelector week={week} />
      </div>
      <p className="text-muted-foreground text-xs">{translate('reportsHeatmapScope')}</p>
      <HeatmapBody state={state} />
    </section>
  );
}
