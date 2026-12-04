import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ReferenceArea,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts';
import { chartAxisTicks } from '@/core/reporting/chart-axis-ticks';
import { weekdayOf } from '@/core/reporting/local-calendar';
import type { StackedDay } from '@/core/reporting/stacked-days';
import { translate } from '@/platform/translate';
import { translateAxisDuration, translateReportDuration } from '@/ui/lib/translate-duration';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/ui/components/ui/chart';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/ui/table';
import type { ShareSlice } from './share-slices';
import { isDimmed, type SelectionProps } from './use-toggle-selection';

interface StackedDailyChartProps extends Pick<SelectionProps, 'selectedKey' | 'onToggle'> {
  days: StackedDay[];
  /** One stacked series per category, bottom to top. */
  series: ShareSlice[];
  /** Draws a dashed reference line at the daily average; omitted when there is nothing to compare. */
  averageMilliseconds?: number;
  accessibleName: string;
  /** Local day key of today; its bar sits on a highlight and its label reads "Today". */
  today?: string;
}

const QUIET_AXIS = { tickLine: false, axisLine: false } as const;
const EVERY_DAY = { interval: 0 } as const;
const STACK_ID = 'day';
// No animation, so a chart screenshot never catches a bar mid-growth.
const BAR_BEHAVIOR = { isAnimationActive: false, className: 'cursor-pointer' } as const;
// Room above the tallest bar for its total label.
const CHART_MARGIN = { top: 20 } as const;

// Up to a week the axis names the weekday (as the prototype does); a longer range would crowd it,
// so it falls back to "03-09" (the year is implied by the range).
const WEEKDAY_MESSAGES = [
  'reportsWeekdaySunday',
  'reportsWeekdayMonday',
  'reportsWeekdayTuesday',
  'reportsWeekdayWednesday',
  'reportsWeekdayThursday',
  'reportsWeekdayFriday',
  'reportsWeekdaySaturday',
];
const MAXIMUM_WEEKDAY_LABELS = 7;

function dayLabelOf(day: string, dayCount: number, today: string | undefined): string {
  if (day === today) return translate('reportsRangeToday');
  if (dayCount > MAXIMUM_WEEKDAY_LABELS) return day.slice(5);
  return translate(WEEKDAY_MESSAGES[weekdayOf(day)] ?? 'reportsColumnDay');
}

// A category with no time that day gets no key at all (not a zero), so the tooltip skips it.
function toChartRow(entry: StackedDay): Record<string, string | number> {
  return { day: entry.day, totalMilliseconds: entry.totalMilliseconds, ...entry.byCategory };
}

function toChartConfig(series: ShareSlice[]): ChartConfig {
  return Object.fromEntries(
    series.map((slice) => [slice.key, { label: slice.label, color: slice.color }]),
  );
}

function TableHeaderRow({ series }: { series: ShareSlice[] }) {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{translate('reportsColumnDay')}</TableHead>
        {series.map((slice) => (
          <TableHead key={slice.key}>{slice.label}</TableHead>
        ))}
        <TableHead>{translate('reportsColumnTime')}</TableHead>
      </TableRow>
    </TableHeader>
  );
}

function DayTableRow({ entry, series }: { entry: StackedDay; series: ShareSlice[] }) {
  return (
    <TableRow>
      <TableCell>{entry.day}</TableCell>
      {series.map((slice) => (
        <TableCell key={slice.key}>
          {translateReportDuration(entry.byCategory[slice.key] ?? 0)}
        </TableCell>
      ))}
      <TableCell>{translateReportDuration(entry.totalMilliseconds)}</TableCell>
    </TableRow>
  );
}

// The SVG bars carry no text a screen reader can walk, so the same numbers are also a real table.
function ScreenReaderTable(props: StackedDailyChartProps) {
  return (
    <div className="sr-only">
      <Table aria-label={props.accessibleName}>
        <TableHeaderRow series={props.series} />
        <TableBody>
          {props.days.map((entry) => (
            <DayTableRow key={entry.day} entry={entry} series={props.series} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface TotalLabelProps {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  index?: number;
}

// Drawn at the top of the stack by the last series (whose own height may be zero).
function renderDayTotal(days: StackedDay[], labelProps: TotalLabelProps) {
  const total = days[labelProps.index ?? -1]?.totalMilliseconds ?? 0;
  if (total === 0) return null;
  const centerX = Number(labelProps.x) + Number(labelProps.width) / 2;
  return (
    <text
      x={centerX}
      y={Number(labelProps.y) - 6}
      textAnchor="middle"
      className="fill-foreground text-[11px] font-medium tabular-nums"
    >
      {translateReportDuration(total)}
    </text>
  );
}

// The stack is one rounded bar: the first series rounds the bottom corners, the last the top.
function radiusOf(index: number, lastIndex: number): [number, number, number, number] {
  const top = index === lastIndex ? 4 : 0;
  const bottom = index === 0 ? 4 : 0;
  return [top, top, bottom, bottom];
}

// A plain function (not a component) so Recharts still sees the bars as direct chart children.
function buildBars(props: StackedDailyChartProps) {
  const lastIndex = props.series.length - 1;
  return props.series.map((slice, index) => (
    <Bar
      key={slice.key}
      dataKey={slice.key}
      name={slice.label}
      stackId={STACK_ID}
      fill={slice.color}
      fillOpacity={isDimmed(props.selectedKey, slice.key) ? 0.25 : 1}
      radius={radiusOf(index, lastIndex)}
      {...BAR_BEHAVIOR}
      onClick={() => props.onToggle(slice.key)}
    >
      {index === lastIndex && (
        <LabelList content={(labelProps) => renderDayTotal(props.days, labelProps)} />
      )}
    </Bar>
  ));
}

// A plain function (not a component) so Recharts still sees the line as a direct chart child.
function buildAverageLine(averageMilliseconds: number | undefined) {
  if (averageMilliseconds === undefined || averageMilliseconds === 0) return null;
  return (
    <ReferenceLine
      y={averageMilliseconds}
      stroke="var(--category-rose)"
      strokeWidth={2}
      ifOverflow="extendDomain"
    />
  );
}

function DayTooltip() {
  return (
    <ChartTooltip
      content={
        <ChartTooltipContent
          labelFormatter={(label) => String(label)}
          formatter={(value, name) => `${name}: ${translateReportDuration(Number(value))}`}
        />
      }
    />
  );
}

interface DayTickProps {
  x?: number;
  y?: number;
  payload?: { value: string };
  today?: string;
  dayCount: number;
}

const TODAY_TICK_CLASS = 'fill-category-deep text-xs font-semibold';

function DayTick({ x, y, payload, today, dayCount }: DayTickProps) {
  const day = payload?.value ?? '';
  const className = day === today ? TODAY_TICK_CLASS : 'fill-muted-foreground text-xs';
  return (
    <text x={x} y={Number(y) + 10} textAnchor="middle" className={className}>
      {dayLabelOf(day, dayCount, today)}
    </text>
  );
}

// A plain function (not a component) so Recharts still sees the area as a direct chart child.
function buildTodayHighlight(today: string | undefined, days: StackedDay[]) {
  if (today === undefined || !days.some((entry) => entry.day === today)) return null;
  return (
    <ReferenceArea
      x1={today}
      x2={today}
      fill="var(--muted)"
      fillOpacity={1}
      radius={8}
      ifOverflow="extendDomain"
    />
  );
}

function buildValueAxis(props: StackedDailyChartProps) {
  const maximum = Math.max(0, ...props.days.map((entry) => entry.totalMilliseconds));
  const ticks = chartAxisTicks(Math.max(maximum, props.averageMilliseconds ?? 0));
  return (
    <YAxis
      ticks={ticks}
      domain={[0, ticks[ticks.length - 1] ?? 0]}
      tickFormatter={translateAxisDuration}
      width={36}
      tick={{ className: 'fill-muted-foreground text-[11px]' }}
      {...QUIET_AXIS}
    />
  );
}

function DailyBars(props: StackedDailyChartProps) {
  return (
    <BarChart data={props.days.map(toChartRow)} margin={CHART_MARGIN} accessibilityLayer>
      <CartesianGrid vertical={false} stroke="var(--border)" />
      {buildTodayHighlight(props.today, props.days)}
      <XAxis
        dataKey="day"
        {...EVERY_DAY}
        tick={<DayTick today={props.today} dayCount={props.days.length} />}
        {...QUIET_AXIS}
      />
      {buildValueAxis(props)}
      <DayTooltip />
      {buildAverageLine(props.averageMilliseconds)}
      {buildBars(props)}
    </BarChart>
  );
}

/**
 * One bar per day of the range (empty days included), stacked by category in each category's
 * color, with the day's total above it. Clicking a segment selects its category (the others
 * are dimmed); the same selection is driven by the legend and the category list. Beside it, a
 * screen-reader-only table with the same numbers.
 */
export function StackedDailyChart(props: StackedDailyChartProps) {
  const config = toChartConfig(props.series);
  return (
    <div>
      <ChartContainer
        config={config}
        role="img"
        aria-label={props.accessibleName}
        className="h-[268px] w-full"
      >
        <DailyBars {...props} />
      </ChartContainer>
      <ScreenReaderTable {...props} />
    </div>
  );
}
