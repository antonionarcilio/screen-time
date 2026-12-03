import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/ui/components/ui/table';
import { MonitoredSiteRow } from './MonitoredSiteRow';

interface SitesTableProps {
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  onEdit: (rule: MonitoringRule) => void;
  onRemove: (rule: MonitoringRule) => void;
}

// Fixed widths per column; the hostname column takes whatever is left.
const COLUMN_HEADERS = [
  { messageName: 'monitoredSitesColumnSite', className: 'pl-4' },
  { messageName: 'monitoredSitesColumnDisplayName', className: 'w-[220px]' },
  { messageName: 'monitoredSitesCategoryLabel', className: 'w-[160px]' },
  { messageName: 'monitoredSitesColumnStatus', className: 'w-[90px]' },
  { messageName: 'monitoredSitesColumnActions', className: 'w-[126px] pr-4' },
];

function SitesTableHeader() {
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

/** The monitored sites as a bordered table, one row per rule. */
export function SitesTable({ rules, categories, onEdit, onRemove }: SitesTableProps) {
  return (
    <div className="overflow-hidden rounded-[10px] border">
      <Table className="table-fixed text-[13px]">
        <SitesTableHeader />
        <TableBody>
          {rules.map((rule) => (
            <MonitoredSiteRow
              key={rule.id}
              rule={rule}
              categories={categories}
              onEdit={onEdit}
              onRemove={onRemove}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
