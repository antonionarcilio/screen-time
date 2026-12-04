import { translate } from '@/platform/translate';
import { translateReportDuration } from '@/ui/lib/translate-duration';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/ui/table';
import { isDimmed, type SelectionProps } from './use-toggle-selection';

export interface TotalsRow {
  key: string;
  label: string;
  /** Second line under the name, e.g. the site's category. */
  caption?: string;
  /** Any CSS color, including `var(--chart-1)`. */
  color: string;
  totalMilliseconds: number;
}

interface TotalsBarChartProps extends Pick<SelectionProps, 'selectedKey' | 'onToggle'> {
  rows: TotalsRow[];
  totalMilliseconds: number;
  accessibleName: string;
  labelHeader: string;
  /** How many rows the list shows; the screen-reader table always has them all. */
  visibleRowCount?: number;
}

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
      <TableCell>{translateReportDuration(row.totalMilliseconds)}</TableCell>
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

function SiteAvatar({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-muted text-muted-foreground flex size-7 items-center justify-center rounded-full text-xs font-semibold uppercase"
    >
      {label.charAt(0)}
    </span>
  );
}

function SiteName({ row }: { row: TotalsRow }) {
  return (
    <span className="flex min-w-0 flex-col gap-px">
      <span className="truncate font-medium">{row.label}</span>
      {row.caption ? (
        <span className="text-muted-foreground truncate text-[11px]">{row.caption}</span>
      ) : null}
    </span>
  );
}

function ShareTrack(props: { row: TotalsRow; percent: number }) {
  return (
    <span aria-hidden="true" className="bg-muted block h-2 w-full overflow-hidden rounded-full">
      <span
        className="block h-full rounded-full"
        style={{ width: `${props.percent}%`, backgroundColor: props.row.color }}
      />
    </span>
  );
}

const ROW_LAYOUT =
  'hover:bg-muted grid w-full grid-cols-[1.75rem_minmax(0,10.5rem)_1fr_4.5rem_2.25rem] items-center gap-x-3 rounded-sm py-2 text-left text-xs';

function RowContents({ row, percent }: { row: TotalsRow; percent: number }) {
  return (
    <>
      <SiteAvatar label={row.label} />
      <SiteName row={row} />
      <ShareTrack row={row} percent={percent} />
      <span className="text-right font-semibold tabular-nums">
        {translateReportDuration(row.totalMilliseconds)}
      </span>
      <span className="text-muted-foreground text-right tabular-nums">{percent}%</span>
    </>
  );
}

function SiteRankingRow(props: TotalsBarsProps & { row: TotalsRow; total: number }) {
  const { row } = props;
  const percent = sharePercent(row, props.total);
  const dimming = isDimmed(props.selectedKey, row.key) ? 'opacity-40' : '';
  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        aria-pressed={props.selectedKey === row.key}
        className={`${ROW_LAYOUT} ${dimming}`}
        onClick={() => props.onToggle(row.key)}
      >
        <RowContents row={row} percent={percent} />
      </button>
    </li>
  );
}

type TotalsBarsProps = Pick<TotalsBarChartProps, 'selectedKey' | 'onToggle'>;

/**
 * Ranking of the rows, largest first: an avatar with the initial, the name, a bar in the row's
 * color, the time and the share. Pressing a row selects it and dims the others (linked with the
 * share chart beside it). Beside it, a screen-reader-only table with the same numbers.
 */
export function TotalsBarChart(props: TotalsBarChartProps) {
  return (
    <div className="max-h-[26rem] overflow-y-auto">
      <ul aria-label={props.accessibleName} className="flex flex-col">
        {props.rows.slice(0, props.visibleRowCount ?? props.rows.length).map((row) => (
          <SiteRankingRow key={row.key} {...props} row={row} total={props.totalMilliseconds} />
        ))}
      </ul>
      <ScreenReaderTable {...props} />
    </div>
  );
}
