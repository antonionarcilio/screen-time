import { useState } from 'react';
import { translate } from '@/platform/translate';
import { buildBackupDocument, serializeBackupDocument } from '@/storage/backup-export';
import type { ScreenTimeDatabase } from '@/storage/database';
import { downloadTextFile } from '@/ui/lib/download-text-file';
import { backupFileName } from './backup-file-name';

export type ExportOutcome =
  { kind: 'none' } | { kind: 'done'; fileName: string } | { kind: 'error'; message: string };

async function exportBackup(database: ScreenTimeDatabase): Promise<ExportOutcome> {
  try {
    const text = serializeBackupDocument(await buildBackupDocument(database));
    const fileName = backupFileName(new Date());
    downloadTextFile(fileName, text, 'application/json');
    return { kind: 'done', fileName };
  } catch (error) {
    return { kind: 'error', message: translate('dataExportFailed', [(error as Error).message]) };
  }
}

/** State of the export button: builds the document, downloads it and remembers the result. */
export function useExportFlow(database: ScreenTimeDatabase) {
  const [outcome, setOutcome] = useState<ExportOutcome>({ kind: 'none' });
  return { outcome, run: async () => setOutcome(await exportBackup(database)) };
}
