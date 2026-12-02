import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable,
  type Header,
  type ReactTable,
} from '@tanstack/react-table';
import { formatClockDuration } from '@/core/reporting/format-duration';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/ui/table';

export interface TotalsRow {
  key: string;
  label: string;
  /** Category color shown as a swatch; absent for rows that have none (sites). */
  color?: string | null;
  totalMilliseconds: number;
}

interface SharedRow extends TotalsRow {
  sharePercent: number;
}

// Only the label column is filterable and only by substring, so just that filter function is registered.
const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { text: sortFn_text },
});
const columnHelper = createColumnHelper<typeof features, SharedRow>();

function LabelCell({ row }: { row: SharedRow }) {
  return (
    <span className="flex items-center gap-2">
      {row.color ? (
        <span
          aria-hidden="true"
          className="size-3 shrink-0 rounded-full border"
          style={{ backgroundColor: row.color }}
        />
      ) : null}
      {row.label}
    </span>
  );
}

function buildColumns(labelHeader: string) {
  return columnHelper.columns([
    columnHelper.accessor('label', {
      header: () => labelHeader,
      filterFn: 'includesString',
      // Case-insensitive, so "example.com" does not sort after every capitalized name.
      sortFn: 'text',
      cell: (cell) => <LabelCell row={cell.row.original} />,
    }),
    columnHelper.accessor('totalMilliseconds', {
      header: () => translate('reportsColumnTime'),
      cell: (cell) => <span className="tabular-nums">{formatClockDuration(cell.getValue())}</span>,
    }),
    columnHelper.accessor('sharePercent', {
      header: () => translate('reportsColumnShare'),
      cell: (cell) => `${cell.getValue()}%`,
    }),
  ]);
}

function toRows(rows: TotalsRow[], totalMilliseconds: number): SharedRow[] {
  return rows.map((row) => ({
    ...row,
    sharePercent: Math.round((row.totalMilliseconds / totalMilliseconds) * 100),
  }));
}

type TotalsReactTable = ReactTable<typeof features, SharedRow>;

const SORT_ARROWS = { asc: ' ▲', desc: ' ▼' };
const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

function SortableHeader(props: {
  table: TotalsReactTable;
  header: Header<typeof features, SharedRow, unknown>;
}) {
  const { table, header } = props;
  const direction = header.column.getIsSorted();
  return (
    <TableHead aria-sort={direction === false ? 'none' : ARIA_SORT[direction]}>
      <Button variant="ghost" size="sm" onClick={header.column.getToggleSortingHandler()}>
        <table.FlexRender header={header} />
        <span aria-hidden="true">{direction === false ? '' : SORT_ARROWS[direction]}</span>
      </Button>
    </TableHead>
  );
}

function TotalsTableHead({ table }: { table: TotalsReactTable }) {
  return (
    <TableHeader>
      {table.getHeaderGroups().map((group) => (
        <TableRow key={group.id}>
          {group.headers.map((header) => (
            <SortableHeader key={header.id} table={table} header={header} />
          ))}
        </TableRow>
      ))}
    </TableHeader>
  );
}

function TotalsTableRows({ table }: { table: TotalsReactTable }) {
  return (
    <TableBody>
      {table.getRowModel().rows.map((row) => (
        <TableRow key={row.id}>
          {row.getAllCells().map((cell) => (
            <TableCell key={cell.id}>
              <table.FlexRender cell={cell} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  );
}

function LabelFilter(props: { table: TotalsReactTable; filterLabel: string }) {
  const column = props.table.getColumn('label');
  const value = column?.getFilterValue();
  return (
    <Input
      type="search"
      className="max-w-xs"
      aria-label={props.filterLabel}
      placeholder={props.filterLabel}
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => column?.setFilterValue(event.target.value)}
    />
  );
}

interface TotalsTableProps {
  rows: TotalsRow[];
  totalMilliseconds: number;
  labelHeader: string;
  /** Id of the heading that names the table, so assistive technology (and tests) can tell tables apart. */
  titleId: string;
  /** When given, a search box above the table filters the rows by their label. */
  filterLabel?: string;
}

// Largest first, the order the reports always showed; clicking a header re-sorts from here.
const INITIAL_STATE = { sorting: [{ id: 'totalMilliseconds', desc: true }] };

/** Time per row (site or category) with its share of the range total; headers sort, the label can be filtered. */
export function TotalsTable(props: TotalsTableProps) {
  const rows = toRows(props.rows, props.totalMilliseconds);
  const table = useTable({
    features,
    columns: buildColumns(props.labelHeader),
    data: rows,
    initialState: INITIAL_STATE,
  });
  return (
    <div className="flex flex-col gap-2">
      {props.filterLabel !== undefined && (
        <LabelFilter table={table} filterLabel={props.filterLabel} />
      )}
      <Table aria-labelledby={props.titleId}>
        <TotalsTableHead table={table} />
        <TotalsTableRows table={table} />
      </Table>
    </div>
  );
}
