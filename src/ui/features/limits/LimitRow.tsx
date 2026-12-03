import { useState } from 'react';
import { PencilIcon, Trash2Icon, type LucideIcon } from 'lucide-react';
import { allowanceMilliseconds, isLimitExhausted } from '@/core/limits/limit-usage';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { removeLimit, setLimitEnabled } from '@/storage/limit-repository';
import { Badge } from '@/ui/components/ui/badge';
import { Button } from '@/ui/components/ui/button';
import { Progress } from '@/ui/components/ui/progress';
import { Switch } from '@/ui/components/ui/switch';
import { TableCell, TableRow } from '@/ui/components/ui/table';
import { translateDuration } from '@/ui/lib/translate-duration';
import { cn } from '@/ui/lib/utils';
import { DeleteLimitDialog } from './DeleteLimitDialog';
import { EditLimitDialog } from './LimitDialogs';
import { findTargetName } from './limit-target-choice';

const MILLISECONDS_PER_MINUTE = 60_000;
const FULL_PERCENT = 100;

export interface LimitRowProps {
  limit: Limit;
  limits: readonly Limit[];
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  usageMilliseconds: number;
}

function minutesAsDuration(minutes: number): string {
  return translateDuration(minutes * MILLISECONDS_PER_MINUTE);
}

interface TargetCellProps {
  limit: Limit;
  targetName: string;
  exhausted: boolean;
}

function TargetCell({ limit, targetName, exhausted }: TargetCellProps) {
  return (
    <TableCell className="px-0 first:pl-4">
      <div className="flex items-center gap-2">
        <span className="text-[13px]">{targetName}</span>
        {exhausted && <Badge tone="danger">{translate('limitsExhaustedMarker')}</Badge>}
        {!limit.enabled && <Badge>{translate('limitsPausedMarker')}</Badge>}
      </div>
    </TableCell>
  );
}

function LimitFigureCells({ limit }: { limit: Limit }) {
  const soft = limit.mode === 'soft';
  const muted = 'text-muted-foreground px-0 text-[13px]';
  return (
    <>
      <TableCell className="px-0 text-[13px]">
        {minutesAsDuration(limit.allowanceMinutes)}
      </TableCell>
      <TableCell className={muted}>
        {translate(soft ? 'limitsModeSoft' : 'limitsModeHard')}
      </TableCell>
      <TableCell className={muted}>{soft ? minutesAsDuration(limit.extraMinutes) : '-'}</TableCell>
    </>
  );
}

function usageText(limit: Limit, usageMilliseconds: number): string {
  const used = translateDuration(usageMilliseconds);
  return translate('limitsUsage', [used, translateDuration(allowanceMilliseconds(limit))]);
}

function usagePercent(limit: Limit, usageMilliseconds: number): number {
  return Math.min(FULL_PERCENT, (usageMilliseconds / allowanceMilliseconds(limit)) * FULL_PERCENT);
}

function UsageCell(props: { limit: Limit; usageMilliseconds: number; exhausted: boolean }) {
  const { limit, usageMilliseconds, exhausted } = props;
  const text = usageText(limit, usageMilliseconds);
  return (
    <TableCell className="px-0">
      <div className="flex items-center gap-2.5">
        <Progress
          value={usagePercent(limit, usageMilliseconds)}
          aria-label={text}
          className="w-[150px] shrink-0"
          indicatorClassName={cn(exhausted && 'bg-destructive')}
        />
        <span className={cn('text-xs', exhausted ? 'text-destructive' : 'text-muted-foreground')}>
          {text}
        </span>
      </div>
    </TableCell>
  );
}

function IconAction(props: {
  icon: LucideIcon;
  label: string;
  className: string;
  onClick: () => void;
}) {
  const Icon = props.icon;
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={cn('size-7', props.className)}
      aria-label={props.label}
      onClick={props.onClick}
    >
      <Icon className="size-3.5" />
    </Button>
  );
}

interface ActionsCellProps {
  limit: Limit;
  targetName: string;
  onEdit: () => void;
  onRemove: () => void;
}

type RowActionProps = { targetName: string; onClick: () => void };

function EditAction({ targetName, onClick }: RowActionProps) {
  return (
    <IconAction
      icon={PencilIcon}
      className="text-muted-foreground"
      label={translate('limitsEditAction', [targetName])}
      onClick={onClick}
    />
  );
}

function RemoveAction({ targetName, onClick }: RowActionProps) {
  return (
    <IconAction
      icon={Trash2Icon}
      className="text-destructive hover:text-destructive"
      label={translate('limitsRemoveAction', [targetName])}
      onClick={onClick}
    />
  );
}

function ToggleSwitch({ limit, targetName }: { limit: Limit; targetName: string }) {
  return (
    <Switch
      size="sm"
      className="mr-1"
      checked={limit.enabled}
      aria-label={translate('limitsToggleAction', [targetName])}
      onCheckedChange={(enabled) => void setLimitEnabled(limit.id, enabled)}
    />
  );
}

function ActionsCell({ limit, targetName, onEdit, onRemove }: ActionsCellProps) {
  return (
    <TableCell className="px-0 last:pr-4">
      <div className="flex items-center gap-1">
        <ToggleSwitch limit={limit} targetName={targetName} />
        <EditAction targetName={targetName} onClick={onEdit} />
        <RemoveAction targetName={targetName} onClick={onRemove} />
      </div>
    </TableCell>
  );
}

interface RowDialogState {
  editing: boolean;
  setEditing: (open: boolean) => void;
  deleting: boolean;
  setDeleting: (open: boolean) => void;
}

function RowDialogs(props: LimitRowProps & RowDialogState & { targetName: string }) {
  const { limit, limits, rules, categories } = props;
  return (
    <>
      <EditLimitDialog
        {...{ limit, limits, rules, categories }}
        open={props.editing}
        onOpenChange={props.setEditing}
      />
      <DeleteLimitDialog
        targetName={props.targetName}
        open={props.deleting}
        onOpenChange={props.setDeleting}
        onConfirm={() => void removeLimit(limit.id)}
      />
    </>
  );
}

function describeTarget({ limit, rules, categories }: LimitRowProps): string {
  return findTargetName(limit.target, rules, categories) ?? translate('limitsTargetMissing');
}

function useRowDialogs(): RowDialogState {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return { editing, setEditing, deleting, setDeleting };
}

/**
 * One limit of the table: target, allowance, mode, extra minutes, today's usage bar and the
 * switch and edit/delete controls, which open their dialogs.
 *
 * @example <LimitRow limit={limit} limits={limits} rules={rules} categories={categories} usageMilliseconds={0} />
 */
export function LimitRow(props: LimitRowProps) {
  const dialogs = useRowDialogs();
  const { limit, usageMilliseconds } = props;
  const targetName = describeTarget(props);
  const exhausted = isLimitExhausted(limit, usageMilliseconds);
  return (
    <TableRow className="h-[52px]">
      <TargetCell limit={limit} targetName={targetName} exhausted={exhausted} />
      <LimitFigureCells limit={limit} />
      <UsageCell limit={limit} usageMilliseconds={usageMilliseconds} exhausted={exhausted} />
      <ActionsCell
        limit={limit}
        targetName={targetName}
        onEdit={() => dialogs.setEditing(true)}
        onRemove={() => dialogs.setDeleting(true)}
      />
      <RowDialogs {...props} {...dialogs} targetName={targetName} />
    </TableRow>
  );
}
