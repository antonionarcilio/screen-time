import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { deleteAllObservedBuckets } from '@/storage/observed-bucket-repository';
import { Button } from '@/ui/components/ui/button';
import { ConfirmationDialog } from '@/ui/components/ConfirmationDialog';
import { StatusMessage } from '@/ui/features/data/DataCard';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';

type DeleteStep =
  | { kind: 'idle' }
  | { kind: 'confirming' }
  | { kind: 'done'; count: number }
  | { kind: 'failed'; message: string };

function useDeleteObservedData(database: ScreenTimeDatabase) {
  const [step, setStep] = useState<DeleteStep>({ kind: 'idle' });
  async function confirm() {
    try {
      setStep({ kind: 'done', count: await deleteAllObservedBuckets(database) });
    } catch (error) {
      const message = translate('settingsDeleteObservedFailed', [(error as Error).message]);
      setStep({ kind: 'failed', message });
    }
  }
  return {
    step,
    request: () => setStep({ kind: 'confirming' }),
    cancel: () => setStep({ kind: 'idle' }),
    confirm: () => void confirm(),
  };
}

function DeleteObservedResult({ step }: { step: DeleteStep }) {
  if (step.kind === 'failed')
    return <FieldError id="delete-observed-error" message={step.message} />;
  if (step.kind !== 'done') return null;
  return <StatusMessage text={translate('settingsDeleteObservedDone', [String(step.count)])} />;
}

function DeleteObservedConfirmation({ flow }: { flow: ReturnType<typeof useDeleteObservedData> }) {
  if (flow.step.kind !== 'confirming') return null;
  return (
    <ConfirmationDialog
      destructive
      title={translate('settingsDeleteObservedQuestion')}
      confirmLabel={translate('settingsDeleteObservedConfirmButton')}
      cancelLabel={translate('dataCancelButton')}
      onConfirm={flow.confirm}
      onCancel={flow.cancel}
    />
  );
}

/** "Delete all observed data": clears the observed totals only, and only after a confirmation. */
export function DeleteObservedData({ database }: { database: ScreenTimeDatabase }) {
  const flow = useDeleteObservedData(database);
  return (
    <div className="flex flex-col gap-3 py-3.5">
      <div>
        <Button variant="outline" onClick={flow.request}>
          {translate('settingsDeleteObservedButton')}
        </Button>
      </div>
      <DeleteObservedConfirmation flow={flow} />
      <DeleteObservedResult step={flow.step} />
    </div>
  );
}
