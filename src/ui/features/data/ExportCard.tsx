import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Button } from '@/ui/components/ui/button';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { DataCard, StatusMessage } from './DataCard';
import { useExportFlow } from './use-export-flow';

/** Export: one button that downloads the versioned backup file. */
export function ExportCard({ database }: { database: ScreenTimeDatabase }) {
  const { outcome, run } = useExportFlow(database);
  return (
    <DataCard title={translate('dataExportTitle')} description={translate('dataExportDescription')}>
      <div>
        <Button onClick={() => void run()}>{translate('dataExportButton')}</Button>
      </div>
      {outcome.kind === 'done' && (
        <StatusMessage text={translate('dataExportDone', [outcome.fileName])} />
      )}
      {outcome.kind === 'error' && <FieldError id="data-export-error" message={outcome.message} />}
    </DataCard>
  );
}
