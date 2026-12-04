import { translate } from '@/platform/translate';
import type { DiscoverSite } from '@/storage/discover-query';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/ui/components/ui/table';
import { DiscoverRow } from './DiscoverRow';

interface DiscoverTableProps {
  sites: readonly DiscoverSite[];
  rules: readonly MonitoringRule[] | undefined;
  excludedHostnames: readonly string[] | undefined;
  database: ScreenTimeDatabase;
}

// Fixed widths per column; the site column takes whatever is left.
const COLUMN_HEADERS = [
  { messageName: 'discoverColumnSite', className: 'pl-4' },
  { messageName: 'discoverColumnTime', className: 'w-[160px]' },
  { messageName: 'discoverColumnVariation', className: 'w-[160px]' },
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

/** Observed sites with their total, change and per-row actions, in the order given (largest first). */
export function DiscoverTable({ sites, rules, excludedHostnames, database }: DiscoverTableProps) {
  return (
    <div className="bg-background overflow-hidden rounded-lg border">
      <Table className="table-fixed text-[13px]">
        <DiscoverTableHeader />
        <TableBody>
          {sites.map((site) => (
            <DiscoverRow
              key={site.hostname}
              site={site}
              rules={rules}
              excludedHostnames={excludedHostnames}
              database={database}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
