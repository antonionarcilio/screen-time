import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import { formatClockAxisDuration, formatClockDuration } from '@/core/reporting/format-duration';
import { translate } from '@/platform/translate';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/ui/components/ui/chart';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/ui/table';
import { DurationTooltipContent } from './DurationBarChart';
import { isDimmed, type SelectionProps } from './use-toggle-selection';

export interface TotalsRow {
  key: string;
  label: string;
  /** Any CSS color, including `var(--chart-1)`. */
  color: string;
  totalMilliseconds: number;
}

interface TotalsBarChartProps extends Pick<SelectionProps, 'selectedKey' | 'onToggle'> {
  rows: TotalsRow[];
  totalMilliseconds: number;
  accessibleName: string;
  labelHeader: string;
}

const chartConfig = {
  totalMilliseconds: { label: 'Time', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const ROW_HEIGHT_PIXELS = 36;
const AXIS_HEIGHT_PIXELS = 32;
const LABEL_WIDTH_PIXELS = 120;
const QUIET_AXIS = { tickLine: false, axisLine: false } as const;

const sharePercent = (row: TotalsRow, total: number) =>
  total === 0 ? 0 : Math.round((row.totalMilliseconds / total) * 100);

function TableHeaderRow({ labelHeader }: { labelHeader: string }) {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{labelHeader}</TableHead>
        <TableHead>{translate('reportsColumnTime')}</TableHead>
        <TableHead>{translate('reportsColumnShare')}</TableHead>
      </TableRow>
    </TableHeader>
  );
}

function TotalsTableRow({ row, total }: { row: TotalsRow; total: number }) {
  return (
    <TableRow>
      <TableCell>{row.label}</TableCell>
      <TableCell>{formatClockDuration(row.totalMilliseconds)}</TableCell>
      <TableCell>{sharePercent(row, total)}%</TableCell>
    </TableRow>
  );
}

// The SVG bars carry no text a screen reader can walk, so the same numbers are also a real table.
function ScreenReaderTable(props: TotalsBarChartProps) {
  return (
    <div className="sr-only">
      <Table aria-label={props.accessibleName}>
        <TableHeaderRow labelHeader={props.labelHeader} />
        <TableBody>
          {props.rows.map((row) => (
            <TotalsTableRow key={row.key} row={row} total={props.totalMilliseconds} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// A plain function (not a component) so Recharts still sees the cells as direct Bar children.
function buildCells(rows: TotalsRow[], selectedKey: string | null) {
  return rows.map((row) => (
    <Cell key={row.key} fill={row.color} fillOpacity={isDimmed(selectedKey, row.key) ? 0.25 : 1} />
  ));
}

function pickRow(props: TotalsBarsProps, index: number): void {
  const row = props.rows[index];
  if (row !== undefined) props.onToggle(row.key);
}

type TotalsBarsProps = Pick<TotalsBarChartProps, 'rows' | 'selectedKey' | 'onToggle'>;

function TotalsBars(props: TotalsBarsProps) {
  return (
    <BarChart data={props.rows} layout="vertical" accessibilityLayer>
      <CartesianGrid horizontal={false} />
      <XAxis type="number" tickFormatter={formatClockAxisDuration} {...QUIET_AXIS} />
      <YAxis type="category" dataKey="label" width={LABEL_WIDTH_PIXELS} {...QUIET_AXIS} />
      <ChartTooltip content={<DurationTooltipContent categoryKey="label" formatLabel={String} />} />
      <Bar
        dataKey="totalMilliseconds"
        radius={4}
        className="cursor-pointer"
        onClick={(_, index) => pickRow(props, index)}
      >
        {buildCells(props.rows, props.selectedKey)}
      </Bar>
    </BarChart>
  );
}

/**
 * Horizontal bars, one per row and largest first, each in its own color; long site names read
 * better on the left than rotated under vertical bars. Clicking a bar selects it and dims the
 * others (linked with the pie beside it). Beside it, a screen-reader-only table
 * with the same numbers.
 */
export function TotalsBarChart(props: TotalsBarChartProps) {
  const heightPixels = props.rows.length * ROW_HEIGHT_PIXELS + AXIS_HEIGHT_PIXELS;
  return (
    <div className="max-h-96 overflow-y-auto">
      <ChartContainer
        config={chartConfig}
        role="img"
        aria-label={props.accessibleName}
        className="w-full"
        style={{ height: heightPixels }}
      >
        {TotalsBars(props)}
      </ChartContainer>
      <ScreenReaderTable {...props} />
    </div>
  );
}
