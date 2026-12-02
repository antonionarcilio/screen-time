import { Pie, PieChart } from 'recharts';
import { formatClockDuration } from '@/core/reporting/format-duration';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/ui/components/ui/chart';
import type { ShareSlice } from './share-slices';

interface ShareChartProps {
  slices: ShareSlice[];
  totalMilliseconds: number;
  accessibleName: string;
}

const sharePercent = (slice: ShareSlice, total: number) =>
  Math.round((slice.totalMilliseconds / total) * 100);

// The legend is real text next to the pie: it names every slice for assistive technology and
// carries the numbers the SVG slices only show on hover.
function ShareLegend({ slices, totalMilliseconds }: Omit<ShareChartProps, 'accessibleName'>) {
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {slices.map((slice) => (
        <li key={slice.key} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 shrink-0 rounded-full border"
            style={{ backgroundColor: slice.color }}
          />
          <span>{slice.label}</span>
          <span className="text-muted-foreground tabular-nums">
            {formatClockDuration(slice.totalMilliseconds)} ({sharePercent(slice, totalMilliseconds)}
            %)
          </span>
        </li>
      ))}
    </ul>
  );
}

function ShareTooltip() {
  return (
    <ChartTooltip
      content={
        <ChartTooltipContent
          hideLabel
          formatter={(value, name) => `${name}: ${formatClockDuration(Number(value))}`}
        />
      }
    />
  );
}

/** Pie of each slice's share of the total, with a text legend. */
export function ShareChart(props: ShareChartProps) {
  const data = props.slices.map((slice) => ({ ...slice, fill: slice.color }));
  return (
    <div className="flex flex-wrap items-center gap-4">
      <ChartContainer
        config={{}}
        role="img"
        aria-label={props.accessibleName}
        className="h-48 w-48"
      >
        <PieChart>
          <ShareTooltip />
          <Pie data={data} dataKey="totalMilliseconds" nameKey="label" innerRadius={40} />
        </PieChart>
      </ChartContainer>
      <ShareLegend slices={props.slices} totalMilliseconds={props.totalMilliseconds} />
    </div>
  );
}
