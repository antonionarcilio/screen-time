import { Trash2Icon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Button } from '@/ui/components/ui/button';
import { ConfirmationDialog } from '@/ui/components/ConfirmationDialog';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { DataCard, StatusMessage } from './DataCard';
import { useDeleteFlow, type PendingDeletion } from './use-delete-flow';

type DeleteFlow = ReturnType<typeof useDeleteFlow>;

function describeQuestion(pending: PendingDeletion): string {
  if (pending.kind === 'all') return translate('dataDeleteAllQuestion');
  return translate('dataDeleteOlderQuestion', [String(pending.days)]);
}

function DeleteConfirmation({ flow }: { flow: DeleteFlow }) {
  if (!flow.pending) return null;
  return (
    <ConfirmationDialog
      destructive
      title={describeQuestion(flow.pending)}
      confirmLabel={translate('dataConfirmDeleteButton')}
      cancelLabel={translate('dataCancelButton')}
      onConfirm={() => void flow.confirm()}
      onCancel={flow.cancel}
    />
  );
}

function DeleteResult({ flow }: { flow: DeleteFlow }) {
  const { outcome } = flow;
  if (flow.pending || outcome.kind === 'none') return null;
  if (outcome.kind === 'error')
    return <FieldError id="data-delete-error" message={outcome.message} />;
  return <StatusMessage text={translate('dataDeleteDone', [String(outcome.count)])} />;
}

function DangerRow(props: { title: ReactNode; description: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[13px] font-medium">{props.title}</span>
        <span className="text-muted-foreground max-w-[420px] text-xs">{props.description}</span>
      </div>
      <div className="flex items-center gap-2">{props.children}</div>
    </div>
  );
}

const DANGER_OUTLINE = 'border-destructive text-destructive';

function DaysInput(props: { id: string; value: string; onChange: (value: string) => void }) {
  return (
    <Input
      id={props.id}
      className="bg-background w-16"
      inputMode="numeric"
      value={props.value}
      onChange={(event) => props.onChange(event.target.value)}
    />
  );
}

function OlderThanRow({ flow }: { flow: DeleteFlow }) {
  const inputId = useId();
  const [typedDays, setTypedDays] = useState('');
  const title = <Label htmlFor={inputId}>{translate('dataDeleteOlderLabel')}</Label>;
  return (
    <DangerRow title={title} description={translate('dataDeleteOlderDescription')}>
      <DaysInput id={inputId} value={typedDays} onChange={setTypedDays} />
      <Button
        variant="outline"
        className={DANGER_OUTLINE}
        onClick={() => flow.requestOlder(typedDays)}
      >
        {translate('dataDeleteOlderButton')}
      </Button>
    </DangerRow>
  );
}

function DeleteAllRow({ flow }: { flow: DeleteFlow }) {
  return (
    <DangerRow
      title={translate('dataDeleteAllTitle')}
      description={translate('dataDeleteAllDescription')}
    >
      <Button variant="destructive" onClick={flow.requestAll}>
        <Trash2Icon aria-hidden="true" />
        {translate('dataDeleteAllButton')}
      </Button>
    </DangerRow>
  );
}

function DeleteRows({ flow }: { flow: DeleteFlow }) {
  return (
    <>
      <OlderThanRow flow={flow} />
      <hr className="border-destructive" />
      <DeleteAllRow flow={flow} />
      <DeleteConfirmation flow={flow} />
      <DeleteResult flow={flow} />
    </>
  );
}

/** Delete: all intervals, or those older than N days; each only after an explicit confirmation. */
export function DeleteIntervalsCard({ database }: { database: ScreenTimeDatabase }) {
  const flow = useDeleteFlow(database);
  const description = translate('dataDeleteDescription');
  return (
    <DataCard danger title={translate('dataDeleteTitle')} description={description}>
      <DeleteRows flow={flow} />
    </DataCard>
  );
}
