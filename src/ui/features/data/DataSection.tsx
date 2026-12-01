import { useMemo } from 'react';
import { translate } from '@/platform/translate';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { DeleteIntervalsCard } from './DeleteIntervalsCard';
import { ExportCard } from './ExportCard';
import { ImportCard } from './ImportCard';

/** Options page section for data tools: export, import and delete. */
export function DataSection({ database }: { database?: ScreenTimeDatabase }) {
  // Opened once per page, like the reports section; tests inject an in-memory database.
  const activeDatabase = useMemo(() => database ?? openScreenTimeDatabase(), [database]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">{translate('dataTitle')}</h2>
        <p className="text-muted-foreground text-sm">{translate('dataDescription')}</p>
      </div>
      <ExportCard database={activeDatabase} />
      <ImportCard database={activeDatabase} />
      <DeleteIntervalsCard database={activeDatabase} />
    </div>
  );
}
