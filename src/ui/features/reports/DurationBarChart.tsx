import type { ComponentProps } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { formatClockAxisDuration, formatClockDuration } from '@/core/reporting/format-duration';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/ui/components/ui/chart';

const chartConfig = {
  totalMilliseconds: { label: 'Time', color: 'var(--chart-1)' },
} satisfies ChartConfig;

// Grid lines carry the scale; ticks and axis lines would only add noise.
const QUIET_AXIS = { tickLine: false, axisLine: false } as const;

interface DurationBarChartProps<Entry extends { totalMilliseconds: number }> {
  entries: Entry[];
  /** Field of each entry that names its bar (day, hour, weekday). */
  categoryKey: keyof Entry & string;
  /** Short axis label of a bar. */
  formatAxisLabel: (value: string | number) => string;
  /** Longer label shown in the tooltip; defaults to the axis label. */
  formatTooltipLabel?: (value: string | number) => string;
  accessibleName: string;
}

type TooltipLabel = (value: string | number) => string;

type TooltipPayload = ComponentProps<typeof ChartTooltipContent>['payload'];

/**
 * The bar's own category value (day, hour or weekday number). It is read from the bar's entry and
 * not from the `label` argument: shadcn swaps any non-string label for the series name ("Time"),
 * so hour and weekday bars (numeric labels) got "Timeh" and a thrown "Invalid weekday: got Time"
 * that unmounted the whole options page.
 */
function categoryValueOf(
  payload: TooltipPayload,
  categoryKey: string,
  fallback: unknown,
): string | number {
  const value = (payload?.[0]?.payload as Record<string, unknown> | undefined)?.[categoryKey];
  if (typeof value === 'string' || typeof value === 'number') return value;
  return String(fallback);
}

/**
 * Tooltip body of a duration chart. Exported so a test can feed it exactly what Recharts feeds it
 * (a numeric `label` for hour and weekday bars) without needing a laid-out chart in jsdom.
 */
export function DurationTooltipContent({
  categoryKey,
  formatLabel,
  ...tooltipProps
}: { categoryKey: string; formatLabel: TooltipLabel } & ComponentProps<
  typeof ChartTooltipContent
>) {
  return (
    <ChartTooltipContent
      {...tooltipProps}
      formatter={(value) => formatClockDuration(Number(value))}
      labelFormatter={(label, payload) => formatLabel(categoryValueOf(payload, categoryKey, label))}
    />
  );
}

function DurationTooltip(props: { categoryKey: string; formatLabel: TooltipLabel }) {
  return <ChartTooltip content={<DurationTooltipContent {...props} />} />;
}

// A plain function (not a component) so Recharts still sees the axes as direct chart children.
function buildAxes<Entry>(
  categoryKey: keyof Entry & string,
  format: (value: string | number) => string,
) {
  return [
    <XAxis
      key="x"
      dataKey={(entry: Entry) => entry[categoryKey] as string | number}
      tickFormatter={format}
      {...QUIET_AXIS}
    />,
    <YAxis key="y" tickFormatter={formatClockAxisDuration} width={64} {...QUIET_AXIS} />,
  ];
}

/**
 * One bar per entry with the duration on the Y axis and in the tooltip, formatted like the
 * tables so the numbers read the same everywhere. Shared by the per-day, per-hour and
 * per-weekday charts.
 */
export function DurationBarChart<Entry extends { totalMilliseconds: number }>(
  props: DurationBarChartProps<Entry>,
) {
  const { categoryKey, formatAxisLabel, formatTooltipLabel = formatAxisLabel } = props;
  return (
    <ChartContainer
      config={chartConfig}
      role="img"
      aria-label={props.accessibleName}
      className="h-64 w-full"
    >
      <BarChart data={props.entries} accessibilityLayer>
        <CartesianGrid vertical={false} />
        {buildAxes(categoryKey, formatAxisLabel)}
        <DurationTooltip categoryKey={categoryKey} formatLabel={formatTooltipLabel} />
        <Bar dataKey="totalMilliseconds" fill="var(--color-totalMilliseconds)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
