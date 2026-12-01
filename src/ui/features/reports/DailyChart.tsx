import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { DayTotal } from '@/core/reporting/range-report';
import { formatDurationLabel } from '@/core/reporting/duration-label';
import { translate } from '@/platform/translate';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/ui/components/ui/chart';

const chartConfig = {
  totalMilliseconds: { label: 'Time', color: 'var(--chart-1)' },
} satisfies ChartConfig;

// "2026-03-09" -> "03-09": the year is implied by the range and would crowd the axis.
const shortDay = (day: string) => day.slice(5);

// Static element, built once: keeps the chart component short and the tooltip identical per render.
const DAILY_TOOLTIP = (
  <ChartTooltip
    content={
      <ChartTooltipContent
        formatter={(value) => formatDurationLabel(Number(value))}
        labelFormatter={(label) => String(label)}
      />
    }
  />
);

/**
 * Bar chart with one bar per day of the range (empty days included). Tooltip and axis use the
 * same hours/minutes label as the table, so the numbers read the same everywhere.
 */
export function DailyChart({ days }: { days: DayTotal[] }) {
  return (
    <ChartContainer
      config={chartConfig}
      role="img"
      aria-label={translate('reportsChartTitle')}
      className="h-64 w-full"
    >
      <BarChart data={days} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickFormatter={shortDay} tickLine={false} axisLine={false} />
        <YAxis tickFormatter={formatDurationLabel} width={64} tickLine={false} axisLine={false} />
        {DAILY_TOOLTIP}
        <Bar dataKey="totalMilliseconds" fill="var(--color-totalMilliseconds)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
