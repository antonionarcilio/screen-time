import { useId, useState } from 'react';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { ConfirmationPanel } from './ConfirmationPanel';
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
    <ConfirmationPanel
      question={describeQuestion(flow.pending)}
      confirmLabel={translate('dataConfirmDeleteButton')}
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

function OlderThanField({ flow }: { flow: DeleteFlow }) {
  const inputId = useId();
  const [typedDays, setTypedDays] = useState('');
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={inputId}>{translate('dataDeleteOlderLabel')}</Label>
      <div className="flex gap-3">
        <Input
          id={inputId}
          inputMode="numeric"
          value={typedDays}
          onChange={(event) => setTypedDays(event.target.value)}
        />
        <Button variant="outline" onClick={() => flow.requestOlder(typedDays)}>
          {translate('dataDeleteOlderButton')}
        </Button>
      </div>
    </div>
  );
}

/** Delete: all intervals, or those older than N days; each only after an explicit confirmation. */
export function DeleteIntervalsCard({ database }: { database: ScreenTimeDatabase }) {
  const flow = useDeleteFlow(database);
  return (
    <DataCard title={translate('dataDeleteTitle')} description={translate('dataDeleteDescription')}>
      <OlderThanField flow={flow} />
      <div>
        <Button variant="outline" onClick={flow.requestAll}>
          {translate('dataDeleteAllButton')}
        </Button>
      </div>
      <DeleteConfirmation flow={flow} />
      <DeleteResult flow={flow} />
    </DataCard>
  );
}
