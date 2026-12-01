import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/ui/components/ui/table';
import { LimitRow } from './LimitRow';

const COLUMN_MESSAGE_NAMES = [
  'limitsColumnTarget',
  'limitsColumnAllowance',
  'limitsColumnMode',
  'limitsColumnExtra',
  'limitsColumnUsage',
  'limitsColumnEnabled',
  'limitsColumnActions',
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
      <TableRow>
        {COLUMN_MESSAGE_NAMES.map((messageName) => (
          <TableHead key={messageName}>{translate(messageName)}</TableHead>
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

/** One row per limit: target, allowance, mode, extra minutes, live usage and the on/off switch. */
export function LimitTable(props: LimitTableProps) {
  if (props.limits.length === 0) {
    return <p className="text-muted-foreground text-sm">{translate('limitsEmpty')}</p>;
  }
  return (
    <Table>
      <LimitTableHeader />
      <TableBody>
        <LimitTableRows {...props} />
      </TableBody>
    </Table>
  );
}
