import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/ui/components/ui/table';
import { LimitRow } from './LimitRow';

// Fixed widths per column; the target column takes whatever is left.
const COLUMN_HEADERS = [
  { messageName: 'limitsColumnTarget', className: 'pl-4' },
  { messageName: 'limitsColumnAllowance', className: 'w-[110px]' },
  { messageName: 'limitsColumnMode', className: 'w-[90px]' },
  { messageName: 'limitsColumnExtra', className: 'w-[100px]' },
  { messageName: 'limitsColumnUsage', className: 'w-[290px]' },
  { messageName: 'limitsColumnActions', className: 'w-[140px] pr-4' },
];

interface LimitTableProps {
  limits: readonly Limit[];
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  usageByLimitId: ReadonlyMap<string, number>;
}

function LimitTableHeader() {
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

function LimitTableRows({ limits, usageByLimitId, ...context }: LimitTableProps) {
  return limits.map((limit) => (
    <LimitRow
      key={limit.id}
      limit={limit}
      limits={limits}
      usageMilliseconds={usageByLimitId.get(limit.id) ?? 0}
      {...context}
    />
  ));
}

/** One row per limit: target, allowance, mode, extra minutes, today's usage and the controls. */
export function LimitTable(props: LimitTableProps) {
  return (
    <div className="bg-background overflow-hidden rounded-[10px] border">
      <Table className="table-fixed text-[13px]">
        <LimitTableHeader />
        <TableBody>
          <LimitTableRows {...props} />
        </TableBody>
      </Table>
    </div>
  );
}
