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

function DiscoverTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{translate('discoverColumnSite')}</TableHead>
        <TableHead>{translate('discoverColumnTime')}</TableHead>
        <TableHead>{translate('discoverColumnActions')}</TableHead>
      </TableRow>
    </TableHeader>
  );
}

/** Observed sites with their total and per-row actions, in the order given (largest first). */
export function DiscoverTable({ totals, rules, database }: DiscoverTableProps) {
  return (
    <Table>
      <DiscoverTableHeader />
      <TableBody>
        {totals.map((total) => (
          <DiscoverRow key={total.hostname} total={total} rules={rules} database={database} />
        ))}
      </TableBody>
    </Table>
  );
}
