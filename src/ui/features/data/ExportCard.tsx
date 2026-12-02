import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { useObservedBucketCount } from '@/ui/hooks/use-observed-bucket-count';
import { Button } from '@/ui/components/ui/button';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { DataCard, StatusMessage } from './DataCard';
import { useExportFlow } from './use-export-flow';

// Warn only when the file will really hold observed totals; otherwise a short note says it does not,
// so the warning keeps its weight. While the count is loading nothing is claimed either way.
function ObservedExportNotice({ database }: { database: ScreenTimeDatabase }) {
  const count = useObservedBucketCount(database);
  if (count === undefined) return null;
  if (count === 0) {
    return <p className="text-muted-foreground text-sm">{translate('dataExportNoObservedNote')}</p>;
  }
  return (
    <p id="data-export-observed-warning" role="note" className="text-destructive text-sm">
      {translate('dataExportObservedWarning')}
    </p>
  );
}

/** Export: one button that downloads the versioned backup file. */
export function ExportCard({ database }: { database: ScreenTimeDatabase }) {
  const { outcome, run } = useExportFlow(database);
  return (
    <DataCard title={translate('dataExportTitle')} description={translate('dataExportDescription')}>
      <ObservedExportNotice database={database} />
      <div>
        <Button aria-describedby="data-export-observed-warning" onClick={() => void run()}>
          {translate('dataExportButton')}
        </Button>
      </div>
      {outcome.kind === 'done' && (
        <StatusMessage text={translate('dataExportDone', [outcome.fileName])} />
      )}
      {outcome.kind === 'error' && <FieldError id="data-export-error" message={outcome.message} />}
    </DataCard>
  );
}
