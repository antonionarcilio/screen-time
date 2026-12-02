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

export interface TotalsRow {
  key: string;
  label: string;
  /** Any CSS color, including `var(--chart-1)`. */
  color: string;
  totalMilliseconds: number;
}

interface TotalsBarChartProps {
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

function TotalsBars({ rows }: { rows: TotalsRow[] }) {
  return (
    <BarChart data={rows} layout="vertical" accessibilityLayer>
      <CartesianGrid horizontal={false} />
      <XAxis type="number" tickFormatter={formatClockAxisDuration} {...QUIET_AXIS} />
      <YAxis type="category" dataKey="label" width={LABEL_WIDTH_PIXELS} {...QUIET_AXIS} />
      <ChartTooltip content={<DurationTooltipContent categoryKey="label" formatLabel={String} />} />
      <Bar dataKey="totalMilliseconds" radius={4}>
        {rows.map((row) => (
          <Cell key={row.key} fill={row.color} />
        ))}
      </Bar>
    </BarChart>
  );
}

/**
 * Horizontal bars, one per row and largest first, each in its own color; long site names read
 * better on the left than rotated under vertical bars. Beside it, a screen-reader-only table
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
        {TotalsBars({ rows: props.rows })}
      </ChartContainer>
      <ScreenReaderTable {...props} />
    </div>
  );
}
