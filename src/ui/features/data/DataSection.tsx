import { useMemo } from 'react';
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
      <ExportCard database={activeDatabase} />
      <ImportCard database={activeDatabase} />
      <DeleteIntervalsCard database={activeDatabase} />
    </div>
  );
}
