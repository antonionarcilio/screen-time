import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { translateDuration } from '@/ui/lib/translate-duration';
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

function DurationTooltip({ formatLabel }: { formatLabel: (value: string | number) => string }) {
  return (
    <ChartTooltip
      content={
        <ChartTooltipContent
          formatter={(value) => translateDuration(Number(value))}
          labelFormatter={(label) => formatLabel(label as string | number)}
        />
      }
    />
  );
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
    <YAxis key="y" tickFormatter={translateDuration} width={64} {...QUIET_AXIS} />,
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
  const { categoryKey, formatAxisLabel } = props;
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
        <DurationTooltip formatLabel={props.formatTooltipLabel ?? formatAxisLabel} />
        <Bar dataKey="totalMilliseconds" fill="var(--color-totalMilliseconds)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
