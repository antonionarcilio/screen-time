import { DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { useObservedBucketCount } from '@/ui/hooks/use-observed-bucket-count';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Button } from '@/ui/components/ui/button';
import { ConfirmationDialog } from '@/ui/components/ConfirmationDialog';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { DataCard, StatusMessage } from './DataCard';
import { useExportFlow, type ExportOutcome } from './use-export-flow';

// Warn only when the file will really hold observed totals; otherwise a short note says it does not,
// so the warning keeps its weight. While the count is loading nothing is claimed either way.
function ObservedExportNotice({ database }: { database: ScreenTimeDatabase }) {
  const count = useObservedBucketCount(database);
  if (count === undefined) return null;
  if (count === 0) {
    return <p className="text-muted-foreground text-sm">{translate('dataExportNoObservedNote')}</p>;
  }
  return (
    <Alert tone="warning" role="note">
      <AlertDescription>{translate('dataExportObservedWarning')}</AlertDescription>
    </Alert>
  );
}

interface ExportDialogProps {
  database: ScreenTimeDatabase;
  onConfirm: () => void;
  onCancel: () => void;
}

function ExportDialog({ database, onConfirm, onCancel }: ExportDialogProps) {
  return (
    <ConfirmationDialog
      title={translate('dataExportButton')}
      confirmLabel={translate('dataExportConfirmButton')}
      cancelLabel={translate('dataCancelButton')}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <ObservedExportNotice database={database} />
    </ConfirmationDialog>
  );
}

function ExportOutcomeMessage({ outcome }: { outcome: ExportOutcome }) {
  if (outcome.kind === 'done') {
    return <StatusMessage text={translate('dataExportDone', [outcome.fileName])} />;
  }
  if (outcome.kind === 'error')
    return <FieldError id="data-export-error" message={outcome.message} />;
  return null;
}

function useExportRequest(run: () => Promise<void>) {
  const [asking, setAsking] = useState(false);
  return {
    asking,
    ask: () => setAsking(true),
    cancel: () => setAsking(false),
    confirm: () => {
      setAsking(false);
      void run();
    },
  };
}

/** Export: a dialog that states what the file holds, then downloads the versioned backup file. */
export function ExportCard({ database }: { database: ScreenTimeDatabase }) {
  const { outcome, run } = useExportFlow(database);
  const request = useExportRequest(run);
  return (
    <DataCard title={translate('dataExportTitle')} description={translate('dataExportDescription')}>
      <div>
        <Button variant="outline" onClick={request.ask}>
          <DownloadIcon aria-hidden="true" />
          {translate('dataExportButton')}
        </Button>
      </div>
      {request.asking && (
        <ExportDialog database={database} onConfirm={request.confirm} onCancel={request.cancel} />
      )}
      <ExportOutcomeMessage outcome={outcome} />
    </DataCard>
  );
}
