import { Cell, Pie, PieChart } from 'recharts';
import { formatClockDuration } from '@/core/reporting/format-duration';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/ui/components/ui/chart';
import { ClearSelectionButton } from './ClearSelectionButton';
import { ColorSwatch } from './ColorSwatch';
import type { ShareSlice } from './share-slices';
import { isDimmed, type SelectionProps } from './use-toggle-selection';

interface ShareChartProps extends SelectionProps {
  slices: ShareSlice[];
  totalMilliseconds: number;
  accessibleName: string;
  /** Names the control that shows every slice again. */
  clearLabel: string;
}

type LegendItemProps = Omit<ShareChartProps, 'slices' | 'accessibleName'> & { slice: ShareSlice };

const sharePercent = (slice: ShareSlice, total: number) =>
  Math.round((slice.totalMilliseconds / total) * 100);

const isSelectable = (slice: ShareSlice) => slice.selectable !== false;

function SliceDescription(props: { slice: ShareSlice; totalMilliseconds: number }) {
  const { slice, totalMilliseconds } = props;
  return (
    <>
      <ColorSwatch color={slice.color} round />
      <span>{slice.label}</span>
      <span className="text-muted-foreground tabular-nums">
        {formatClockDuration(slice.totalMilliseconds)} ({sharePercent(slice, totalMilliseconds)}%)
      </span>
    </>
  );
}

function PickableLegendItem(props: LegendItemProps & { dimming: string }) {
  const { slice } = props;
  return (
    <li>
      <button
        type="button"
        aria-pressed={props.selectedKey === slice.key}
        className={`hover:bg-muted flex items-center gap-2 rounded-sm px-1 py-0.5 text-left ${props.dimming}`}
        onClick={() => props.onToggle(slice.key)}
      >
        <SliceDescription slice={slice} totalMilliseconds={props.totalMilliseconds} />
      </button>
    </li>
  );
}

function ShareLegendItem(props: LegendItemProps) {
  const { slice } = props;
  const dimming = isDimmed(props.selectedKey, slice.key) ? 'opacity-40' : '';
  if (isSelectable(slice)) return <PickableLegendItem {...props} dimming={dimming} />;
  return (
    <li className={`flex items-center gap-2 px-1 py-0.5 ${dimming}`}>
      <SliceDescription slice={slice} totalMilliseconds={props.totalMilliseconds} />
    </li>
  );
}

// The legend is real text next to the pie: it names every slice for assistive technology, carries
// the numbers the SVG slices only show on hover, and is the keyboard path to the linked selection.
function ShareLegend(props: Omit<ShareChartProps, 'accessibleName'>) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1 text-sm">
        {props.slices.map((slice) => (
          <ShareLegendItem key={slice.key} {...props} slice={slice} />
        ))}
      </ul>
      <ClearSelectionButton
        visible={props.selectedKey !== null}
        label={props.clearLabel}
        onClick={props.onClear}
      />
    </div>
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

// A plain function (not a component) so Recharts still sees the cells as direct Pie children.
function buildCells(slices: ShareSlice[], selectedKey: string | null) {
  return slices.map((slice) => (
    <Cell
      key={slice.key}
      fill={slice.color}
      fillOpacity={isDimmed(selectedKey, slice.key) ? 0.25 : 1}
      className={isSelectable(slice) ? 'cursor-pointer' : undefined}
    />
  ));
}

function pickSlice(props: ShareChartProps, index: number): void {
  const slice = props.slices[index];
  if (slice !== undefined && isSelectable(slice)) props.onToggle(slice.key);
}

function SharePie(props: ShareChartProps) {
  return (
    <PieChart>
      <ShareTooltip />
      <Pie
        data={props.slices}
        dataKey="totalMilliseconds"
        nameKey="label"
        innerRadius={40}
        onClick={(_, index) => pickSlice(props, index)}
      >
        {buildCells(props.slices, props.selectedKey)}
      </Pie>
    </PieChart>
  );
}

/**
 * Pie of each slice's share of the total, with a text legend. Clicking a slice or its legend
 * entry selects it (the others are dimmed); picking it again, or the clear control, shows all.
 */
export function ShareChart(props: ShareChartProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <ChartContainer
        config={{}}
        role="img"
        aria-label={props.accessibleName}
        className="h-48 w-48"
      >
        <SharePie {...props} />
      </ChartContainer>
      <ShareLegend {...props} />
    </div>
  );
}
