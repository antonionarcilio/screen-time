import {
  createColumnHelper,
  tableFeatures,
  useTable,
  type ReactTable,
} from '@tanstack/react-table';
import { translateDuration } from '@/ui/lib/translate-duration';
import { translate } from '@/platform/translate';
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

// Core-only table: sorting and filtering belong to later issues of #1 and register their features here.
const features = tableFeatures({});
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
      cell: (cell) => <LabelCell row={cell.row.original} />,
    }),
    columnHelper.accessor('totalMilliseconds', {
      header: () => translate('reportsColumnTime'),
      cell: (cell) => translateDuration(cell.getValue()),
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

function TotalsTableHead({ table }: { table: TotalsReactTable }) {
  return (
    <TableHeader>
      {table.getHeaderGroups().map((group) => (
        <TableRow key={group.id}>
          {group.headers.map((header) => (
            <TableHead key={header.id}>
              {header.isPlaceholder ? null : <table.FlexRender header={header} />}
            </TableHead>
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

interface TotalsTableProps {
  rows: TotalsRow[];
  totalMilliseconds: number;
  labelHeader: string;
  /** Id of the heading that names the table, so assistive technology (and tests) can tell tables apart. */
  titleId: string;
}

/** Time per row (site or category), as given, with its share of the range total. */
export function TotalsTable(props: TotalsTableProps) {
  const rows = toRows(props.rows, props.totalMilliseconds);
  const table = useTable({ features, columns: buildColumns(props.labelHeader), data: rows });
  return (
    <Table aria-labelledby={props.titleId}>
      <TotalsTableHead table={table} />
      <TotalsTableRows table={table} />
    </Table>
  );
}
