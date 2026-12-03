import { GlobeIcon, PencilIcon, Trash2Icon, type LucideIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { setMonitoringRuleEnabled } from '@/storage/monitoring-rule-repository';
import { Badge } from '@/ui/components/ui/badge';
import { Button } from '@/ui/components/ui/button';
import { Switch } from '@/ui/components/ui/switch';
import { TableCell, TableRow } from '@/ui/components/ui/table';

interface MonitoredSiteRowProps {
  rule: MonitoringRule;
  categories: readonly Category[];
  onEdit: (rule: MonitoringRule) => void;
  onRemove: (rule: MonitoringRule) => void;
}

function HostnameCell({ hostname }: { hostname: string }) {
  return (
    <TableCell className="px-0 first:pl-4">
      <div className="flex items-center gap-2.5">
        <span className="bg-muted text-muted-foreground flex size-[22px] items-center justify-center rounded-md">
          <GlobeIcon className="size-3" aria-hidden="true" />
        </span>
        <span className="text-[13px]">{hostname}</span>
      </div>
    </TableCell>
  );
}

function CategoryCell({ category }: { category: Category | undefined }) {
  return (
    <TableCell className="px-0">
      <Badge tone={category ? 'success' : 'neutral'}>
        {category?.name ?? translate('categoryUncategorized')}
      </Badge>
    </TableCell>
  );
}

function IconAction(props: {
  label: string;
  onClick: () => void;
  className: string;
  icon: LucideIcon;
}) {
  const Icon = props.icon;
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={`size-7 ${props.className}`}
      aria-label={props.label}
      onClick={props.onClick}
    >
      <Icon className="size-3.5" />
    </Button>
  );
}

type RowActionProps = Pick<MonitoredSiteRowProps, 'rule'> & {
  onClick: (rule: MonitoringRule) => void;
};

function EditAction({ rule, onClick }: RowActionProps) {
  return (
    <IconAction
      icon={PencilIcon}
      className="text-muted-foreground"
      label={translate('monitoredSitesEditAction', [rule.displayName])}
      onClick={() => onClick(rule)}
    />
  );
}

function RemoveAction({ rule, onClick }: RowActionProps) {
  return (
    <IconAction
      icon={Trash2Icon}
      className="text-destructive hover:text-destructive"
      label={translate('monitoredSitesRemoveAction', [rule.displayName])}
      onClick={() => onClick(rule)}
    />
  );
}

function ActionsCell(props: Pick<MonitoredSiteRowProps, 'rule' | 'onEdit' | 'onRemove'>) {
  return (
    <TableCell className="px-0 last:pr-4">
      <div className="flex items-center gap-1">
        <EditAction rule={props.rule} onClick={props.onEdit} />
        <RemoveAction rule={props.rule} onClick={props.onRemove} />
      </div>
    </TableCell>
  );
}

/** One monitored site as a table row: hostname, name, category, on/off switch and its actions. */
export function MonitoredSiteRow({ rule, categories, onEdit, onRemove }: MonitoredSiteRowProps) {
  const category = categories.find((candidate) => candidate.id === rule.categoryId);
  return (
    <TableRow className="h-[52px]">
      <HostnameCell hostname={rule.hostnamePattern} />
      <TableCell className="px-0 text-[13px]">{rule.displayName}</TableCell>
      <CategoryCell category={category} />
      <TableCell className="px-0">
        <Switch
          checked={rule.enabled}
          aria-label={translate('monitoredSitesToggleAction', [rule.displayName])}
          onCheckedChange={(enabled) => void setMonitoringRuleEnabled(rule.id, enabled)}
        />
      </TableCell>
      <ActionsCell rule={rule} onEdit={onEdit} onRemove={onRemove} />
    </TableRow>
  );
}
