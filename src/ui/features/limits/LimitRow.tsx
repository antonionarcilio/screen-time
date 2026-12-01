import { useState } from 'react';
import { allowanceMilliseconds, isLimitExhausted } from '@/core/limits/limit-usage';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { removeLimit, setLimitEnabled, updateLimit } from '@/storage/limit-repository';
import { Button } from '@/ui/components/ui/button';
import { Switch } from '@/ui/components/ui/switch';
import { TableCell, TableRow } from '@/ui/components/ui/table';
import { translateDuration } from '@/ui/lib/translate-duration';
import { LimitForm } from './LimitForm';
import { findTargetName } from './limit-target-choice';

const MILLISECONDS_PER_MINUTE = 60_000;

export interface LimitRowProps {
  limit: Limit;
  limits: readonly Limit[];
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  usageMilliseconds: number;
}

function Marker({ messageName }: { messageName: string }) {
  return (
    <span className="bg-muted text-muted-foreground ml-2 rounded px-1.5 py-0.5 text-xs font-medium">
      {translate(messageName)}
    </span>
  );
}

function UsageCell({
  limit,
  usageMilliseconds,
}: Pick<LimitRowProps, 'limit' | 'usageMilliseconds'>) {
  const used = translateDuration(usageMilliseconds);
  const allowed = translateDuration(allowanceMilliseconds(limit));
  return (
    <TableCell>
      {translate('limitsUsage', [used, allowed])}
      {isLimitExhausted(limit, usageMilliseconds) && <Marker messageName="limitsExhaustedMarker" />}
      {!limit.enabled && <Marker messageName="limitsPausedMarker" />}
    </TableCell>
  );
}

function RemoveLimitButton({ limit, targetName }: { limit: Limit; targetName: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={translate('limitsRemoveAction', [targetName])}
      onClick={() => void removeLimit(limit.id)}
    >
      {translate('limitsRemoveButton')}
    </Button>
  );
}

function LimitActions(props: { limit: Limit; targetName: string; onEdit: () => void }) {
  return (
    <TableCell className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        aria-label={translate('limitsEditAction', [props.targetName])}
        onClick={props.onEdit}
      >
        {translate('limitsEditButton')}
      </Button>
      <RemoveLimitButton limit={props.limit} targetName={props.targetName} />
    </TableCell>
  );
}

function minutesAsDuration(minutes: number): string {
  return translateDuration(minutes * MILLISECONDS_PER_MINUTE);
}

function LimitFigureCells({ limit }: { limit: Limit }) {
  const soft = limit.mode === 'soft';
  return (
    <>
      <TableCell>{minutesAsDuration(limit.allowanceMinutes)}</TableCell>
      <TableCell>{translate(soft ? 'limitsModeSoft' : 'limitsModeHard')}</TableCell>
      <TableCell>{soft ? minutesAsDuration(limit.extraMinutes) : '-'}</TableCell>
    </>
  );
}

function EnabledCell({ limit, targetName }: { limit: Limit; targetName: string }) {
  return (
    <TableCell>
      <Switch
        checked={limit.enabled}
        aria-label={translate('limitsToggleAction', [targetName])}
        onCheckedChange={(enabled) => void setLimitEnabled(limit.id, enabled)}
      />
    </TableCell>
  );
}

function LimitSummaryRow(props: LimitRowProps & { onEdit: () => void }) {
  const { limit, rules, categories } = props;
  const targetName =
    findTargetName(limit.target, rules, categories) ?? translate('limitsTargetMissing');
  return (
    <TableRow>
      <TableCell className="font-medium">{targetName}</TableCell>
      <LimitFigureCells limit={limit} />
      <UsageCell limit={limit} usageMilliseconds={props.usageMilliseconds} />
      <EnabledCell limit={limit} targetName={targetName} />
      <LimitActions limit={limit} targetName={targetName} onEdit={props.onEdit} />
    </TableRow>
  );
}

function EditLimitRow(props: LimitRowProps & { onDone: () => void }) {
  const { limit, onDone, ...formProps } = props;
  const save = async (draft: Parameters<typeof updateLimit>[1]) => {
    await updateLimit(limit.id, draft);
    onDone();
  };
  return (
    <TableRow>
      <TableCell colSpan={7}>
        <LimitForm
          {...formProps}
          initialLimit={limit}
          submitMessageName="limitsSaveButton"
          onSubmit={save}
          onCancel={onDone}
        />
      </TableCell>
    </TableRow>
  );
}

/** One limit of the table: its figures and controls, or the edit form in its place. */
export function LimitRow(props: LimitRowProps) {
  const [editing, setEditing] = useState(false);
  if (editing) return <EditLimitRow {...props} onDone={() => setEditing(false)} />;
  return <LimitSummaryRow {...props} onEdit={() => setEditing(true)} />;
}
