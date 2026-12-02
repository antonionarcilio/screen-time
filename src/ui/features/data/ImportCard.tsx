import { useId } from 'react';
import { translate } from '@/platform/translate';
import type { BackupDocument } from '@/schemas/backup-document';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { ConfirmationPanel } from './ConfirmationPanel';
import { DataCard, StatusMessage } from './DataCard';
import { useImportFlow, type ImportStep } from './use-import-flow';

function backupCounts(document: BackupDocument): string[] {
  const { monitoringRules, categories, intervals } = document;
  return [monitoringRules.length, categories.length, intervals.length].map(String);
}

// The confirmation must say when the file switches on monitor everything or carries observed totals,
// since the user may not remember what the backup holds.
function ImportSensitiveNotes({ document }: { document: BackupDocument }) {
  const observedCount = document.observed.length;
  return (
    <>
      {document.settings.monitoringMode === 'all' && (
        <p className="text-sm">{translate('dataImportConfirmMonitorEverything')}</p>
      )}
      {observedCount > 0 && (
        <p className="text-sm">{translate('dataImportConfirmObserved', [String(observedCount)])}</p>
      )}
    </>
  );
}

type ImportFlow = ReturnType<typeof useImportFlow>;

function ImportConfirmation({ step, flow }: { step: ImportStep; flow: ImportFlow }) {
  if (step.kind !== 'awaiting-confirmation') return null;
  const counts = backupCounts(step.document);
  return (
    <ConfirmationPanel
      question={translate('dataImportConfirmQuestion', [step.fileName, ...counts])}
      confirmLabel={translate('dataImportConfirmButton')}
      onConfirm={() => void flow.confirm()}
      onCancel={flow.cancel}
    >
      <ImportSensitiveNotes document={step.document} />
    </ConfirmationPanel>
  );
}

function ImportResult({ step }: { step: ImportStep }) {
  if (step.kind === 'rejected' || step.kind === 'failed') {
    return <FieldError id="data-import-error" message={step.message} />;
  }
  if (step.kind !== 'done') return null;
  return <StatusMessage text={translate('dataImportDone', backupCounts(step.document))} />;
}

/** Import: pick a file (validated whole, nothing written), then confirm the full replacement. */
export function ImportCard({ database }: { database: ScreenTimeDatabase }) {
  const inputId = useId();
  const flow = useImportFlow(database);
  return (
    <DataCard title={translate('dataImportTitle')} description={translate('dataImportDescription')}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={inputId}>{translate('dataImportFileLabel')}</Label>
        <Input
          id={inputId}
          type="file"
          accept=".json,application/json"
          onChange={flow.chooseFile}
        />
      </div>
      <ImportResult step={flow.step} />
      <ImportConfirmation step={flow.step} flow={flow} />
    </DataCard>
  );
}
