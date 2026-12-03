import { useRef } from 'react';
import { translate } from '@/platform/translate';
import type { BackupDocument } from '@/schemas/backup-document';
import type { ScreenTimeDatabase } from '@/storage/database';
import { UploadIcon } from 'lucide-react';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Button } from '@/ui/components/ui/button';
import { ConfirmationDialog } from '@/ui/components/ConfirmationDialog';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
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
  const monitorsEverything = document.settings.monitoringMode === 'all';
  if (!monitorsEverything && observedCount === 0) return null;
  return (
    <Alert tone="warning" role="note">
      <AlertDescription>
        {monitorsEverything && <p>{translate('dataImportConfirmMonitorEverything')}</p>}
        {observedCount > 0 && (
          <p>{translate('dataImportConfirmObserved', [String(observedCount)])}</p>
        )}
      </AlertDescription>
    </Alert>
  );
}

type ImportFlow = ReturnType<typeof useImportFlow>;

function ImportConfirmation({ step, flow }: { step: ImportStep; flow: ImportFlow }) {
  if (step.kind !== 'awaiting-confirmation') return null;
  const counts = backupCounts(step.document);
  return (
    <ConfirmationDialog
      destructive
      title={translate('dataImportConfirmQuestion', [step.fileName, ...counts])}
      confirmLabel={translate('dataImportConfirmButton')}
      cancelLabel={translate('dataCancelButton')}
      onConfirm={() => void flow.confirm()}
      onCancel={flow.cancel}
    >
      <ImportSensitiveNotes document={step.document} />
    </ConfirmationDialog>
  );
}

function ImportResult({ step }: { step: ImportStep }) {
  if (step.kind === 'rejected' || step.kind === 'failed') {
    return <FieldError id="data-import-error" message={step.message} />;
  }
  if (step.kind !== 'done') return null;
  return <StatusMessage text={translate('dataImportDone', backupCounts(step.document))} />;
}

function chosenFileText(step: ImportStep): string {
  if (step.kind === 'awaiting-confirmation') return step.fileName;
  return translate('dataImportNoFile');
}

function ChooseFileButton({ onChange }: { onChange: ImportFlow['chooseFile'] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        hidden
        tabIndex={-1}
        aria-label={translate('dataImportFileLabel')}
        accept=".json,application/json"
        onChange={onChange}
      />
      <Button variant="outline" onClick={() => inputRef.current?.click()}>
        <UploadIcon aria-hidden="true" />
        {translate('dataImportChooseFile')}
      </Button>
    </>
  );
}

function ChooseFileRow({ flow }: { flow: ImportFlow }) {
  return (
    <div className="flex items-center gap-2.5">
      <ChooseFileButton onChange={flow.chooseFile} />
      <span className="text-muted-foreground text-sm">{chosenFileText(flow.step)}</span>
    </div>
  );
}

/** Import: pick a file (validated whole, nothing written), then confirm the full replacement. */
export function ImportCard({ database }: { database: ScreenTimeDatabase }) {
  const flow = useImportFlow(database);
  return (
    <DataCard title={translate('dataImportTitle')} description={translate('dataImportDescription')}>
      <ChooseFileRow flow={flow} />
      <ImportResult step={flow.step} />
      <ImportConfirmation step={flow.step} flow={flow} />
    </DataCard>
  );
}
