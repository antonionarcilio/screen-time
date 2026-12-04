import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import type { DayComparison } from '@/core/reporting/day-comparison';
import { weekdayOf } from '@/core/reporting/local-calendar';
import type { RangeReport } from '@/core/reporting/range-report';
import { compareWeeks, type DayPairing } from '@/core/reporting/weekly-comparison';
import { translate } from '@/platform/translate';
import { ChartContainer, type ChartConfig } from '@/ui/components/ui/chart';
import { translateReportDuration } from '@/ui/lib/translate-duration';
import { cn } from '@/ui/lib/utils';
import { ColorSwatch } from './ColorSwatch';
import { ReportCard } from './ReportCard';
import { ReportCardHeader } from './ReportCardHeader';

const CURRENT_COLOR = 'var(--category-green)';
const PREVIOUS_COLOR = 'var(--chart-neutral)';
const WEEKDAY_MESSAGES = [
  'reportsWeekdaySunday',
  'reportsWeekdayMonday',
  'reportsWeekdayTuesday',
  'reportsWeekdayWednesday',
  'reportsWeekdayThursday',
  'reportsWeekdayFriday',
  'reportsWeekdaySaturday',
];

interface WeeklyComparisonCardProps {
  /** The week that ends on the range's last day. */
  currentWeek: RangeReport;
  /** The seven days before it; null when there is nothing earlier to compare with. */
  previousWeek: RangeReport | null;
  today: string;
}

const CHART_CONFIG: ChartConfig = {
  currentMilliseconds: { label: 'current', color: CURRENT_COLOR },
  previousMilliseconds: { label: 'previous', color: PREVIOUS_COLOR },
};

function arrowText(comparison: DayComparison): string {
  if (comparison.direction === 'up') return `↑ ${comparison.percent}%`;
  if (comparison.direction === 'down') return `↓ ${comparison.percent}%`;
  return '→ 0%';
}

function TotalDelta({ comparison }: { comparison: DayComparison }) {
  if (comparison.direction === 'unavailable') return null;
  const tone =
    comparison.direction === 'same'
      ? 'bg-muted text-muted-foreground'
      : 'bg-feedback-success-soft text-category-deep';
  return (
    <span className={cn('rounded-sm px-2 py-[3px] text-[11px] font-semibold', tone)}>
      {arrowText(comparison)}
    </span>
  );
}

function CategoryDelta(props: { name: string; comparison: DayComparison }) {
  return (
    <span className="bg-muted flex gap-1 rounded-sm px-2 py-[3px] text-[11px]">
      <span className="text-muted-foreground">{props.name}</span>
      <span className="font-semibold">{arrowText(props.comparison)}</span>
    </span>
  );
}

function dayLabelOf(day: string, today: string): string {
  if (day === today) return translate('reportsRangeToday');
  return translate(WEEKDAY_MESSAGES[weekdayOf(day)] ?? 'reportsColumnDay');
}

function ScreenReaderRow({ entry, today }: { entry: DayPairing; today: string }) {
  return (
    <tr>
      <td>{dayLabelOf(entry.day, today)}</td>
      <td>{translateReportDuration(entry.currentMilliseconds)}</td>
      <td>{translateReportDuration(entry.previousMilliseconds)}</td>
    </tr>
  );
}

function ScreenReaderTable({ days, today }: { days: DayPairing[]; today: string }) {
  return (
    <table className="sr-only" aria-label={translate('reportsWeeklyTitle')}>
      <thead>
        <tr>
          <th>{translate('reportsColumnDay')}</th>
          <th>{translate('reportsWeeklyCurrentLabel')}</th>
          <th>{translate('reportsWeeklyPreviousLabel')}</th>
        </tr>
      </thead>
      <tbody>
        {days.map((entry) => (
          <ScreenReaderRow key={entry.day} entry={entry} today={today} />
        ))}
      </tbody>
    </table>
  );
}

function WeekAxis() {
  return (
    <XAxis
      dataKey="label"
      axisLine={{ stroke: 'var(--border)' }}
      tickLine={false}
      tick={{ className: 'fill-muted-foreground text-[11px]' }}
    />
  );
}

const BAR_LOOK = { radius: 3, isAnimationActive: false } as const;

function PairedBars({ days, today }: { days: DayPairing[]; today: string }) {
  const data = days.map((entry) => ({ ...entry, label: dayLabelOf(entry.day, today) }));
  return (
    <ChartContainer config={CHART_CONFIG} className="h-44 w-full" aria-hidden="true">
      <BarChart data={data} barGap={4} barSize={20} accessibilityLayer={false}>
        <CartesianGrid vertical={false} horizontal={false} />
        <WeekAxis />
        <Bar dataKey="previousMilliseconds" fill={PREVIOUS_COLOR} {...BAR_LOOK} />
        <Bar dataKey="currentMilliseconds" fill={CURRENT_COLOR} {...BAR_LOOK} />
      </BarChart>
    </ChartContainer>
  );
}

function WeekLegend() {
  return (
    <ul className="text-muted-foreground flex gap-4 text-[11px]">
      <li className="flex items-center gap-1.5">
        <ColorSwatch color={CURRENT_COLOR} />
        {translate('reportsWeeklyCurrentLabel')}
      </li>
      <li className="flex items-center gap-1.5">
        <ColorSwatch color={PREVIOUS_COLOR} />
        {translate('reportsWeeklyPreviousLabel')}
      </li>
    </ul>
  );
}

interface WeekFiguresProps {
  currentWeek: WeeklyComparisonCardProps['currentWeek'];
  comparison: ReturnType<typeof compareWeeks>;
}

function WeekCategoryDeltas({ comparison }: { comparison: WeekFiguresProps['comparison'] }) {
  return comparison.categories.map((entry) => (
    <CategoryDelta
      key={entry.categoryId ?? 'uncategorized'}
      name={entry.name ?? translate('categoryUncategorized')}
      comparison={entry.comparison}
    />
  ));
}

function WeekFigures({ currentWeek, comparison }: WeekFiguresProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="text-[22px] leading-7 font-semibold tabular-nums">
        {translateReportDuration(currentWeek.totalMilliseconds)}
      </span>
      <TotalDelta comparison={comparison.total} />
      <WeekCategoryDeltas comparison={comparison} />
    </div>
  );
}

/**
 * "This week x previous week": the seven days ending on the range's last day beside the seven
 * before, the total with its change and the change of each category. Needs a previous week to say
 * anything about change; without one the bars show the week alone.
 */
export function WeeklyComparisonCard({
  currentWeek,
  previousWeek,
  today,
}: WeeklyComparisonCardProps) {
  const comparison = compareWeeks(currentWeek, previousWeek);
  return (
    <ReportCard labelledBy="reports-weekly-title" className="gap-3.5">
      <ReportCardHeader
        id="reports-weekly-title"
        title={translate('reportsWeeklyTitle')}
        subtitle={translate('reportsWeeklySubtitle')}
      />
      <WeekFigures currentWeek={currentWeek} comparison={comparison} />
      <PairedBars days={comparison.days} today={today} />
      <ScreenReaderTable days={comparison.days} today={today} />
      <WeekLegend />
    </ReportCard>
  );
}
