import type { ObservedHostnameTotal } from '@/core/observation/observed-totals';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/ui/components/ui/table';
import { DiscoverRow } from './DiscoverRow';

interface DiscoverTableProps {
  totals: readonly ObservedHostnameTotal[];
  rules: readonly MonitoringRule[] | undefined;
  database: ScreenTimeDatabase;
}

// Fixed widths per column; the site column takes whatever is left.
const COLUMN_HEADERS = [
  { messageName: 'discoverColumnSite', className: 'pl-4' },
  { messageName: 'discoverColumnTime', className: 'w-[160px]' },
  { messageName: 'discoverColumnActions', className: 'w-[260px] pr-4' },
];

function DiscoverTableHeader() {
  return (
    <TableHeader>
      <TableRow className="bg-muted hover:bg-muted">
        {COLUMN_HEADERS.map(({ messageName, className }) => (
          <TableHead
            key={messageName}
            className={`text-muted-foreground px-0 text-xs ${className}`}
          >
            {translate(messageName)}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

/** Observed sites with their total and per-row actions, in the order given (largest first). */
export function DiscoverTable({ totals, rules, database }: DiscoverTableProps) {
  return (
    <div className="bg-background overflow-hidden rounded-lg border">
      <Table className="table-fixed text-[13px]">
        <DiscoverTableHeader />
        <TableBody>
          {totals.map((total) => (
            <DiscoverRow key={total.hostname} total={total} rules={rules} database={database} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
