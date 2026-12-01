import {
  createColumnHelper,
  tableFeatures,
  useTable,
  type ReactTable,
} from '@tanstack/react-table';
import { formatDurationLabel } from '@/core/reporting/duration-label';
import type { SiteTotal } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/ui/table';

interface SiteRow extends SiteTotal {
  sharePercent: number;
}

// Core-only table: sorting and filtering belong to later issues of #1 and register their features here.
const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, SiteRow>();

function buildColumns() {
  return columnHelper.columns([
    columnHelper.accessor('displayName', { header: () => translate('reportsColumnSite') }),
    columnHelper.accessor('totalMilliseconds', {
      header: () => translate('reportsColumnTime'),
      cell: (cell) => formatDurationLabel(cell.getValue()),
    }),
    columnHelper.accessor('sharePercent', {
      header: () => translate('reportsColumnShare'),
      cell: (cell) => `${cell.getValue()}%`,
    }),
  ]);
}

function toRows(sites: SiteTotal[], totalMilliseconds: number): SiteRow[] {
  return sites.map((site) => ({
    ...site,
    sharePercent: Math.round((site.totalMilliseconds / totalMilliseconds) * 100),
  }));
}

type SiteReactTable = ReactTable<typeof features, SiteRow>;

function SiteTableHead({ table }: { table: SiteReactTable }) {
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

function SiteTableRows({ table }: { table: SiteReactTable }) {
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

/** Time per site, largest first, with its share of the range total. */
export function SiteTable(props: { sites: SiteTotal[]; totalMilliseconds: number }) {
  const rows = toRows(props.sites, props.totalMilliseconds);
  const table = useTable({ features, columns: buildColumns(), data: rows });
  return (
    <Table>
      <SiteTableHead table={table} />
      <SiteTableRows table={table} />
    </Table>
  );
}
