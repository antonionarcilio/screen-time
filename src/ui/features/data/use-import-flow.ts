import { useState, type ChangeEvent } from 'react';
import { translate } from '@/platform/translate';
import type { BackupDocument } from '@/schemas/backup-document';
import { importBackup, parseBackupText } from '@/storage/backup-import';
import type { ScreenTimeDatabase } from '@/storage/database';

export type ImportStep =
  | { kind: 'none' }
  | { kind: 'rejected'; message: string }
  | { kind: 'awaiting-confirmation'; fileName: string; document: BackupDocument }
  | { kind: 'done'; document: BackupDocument }
  | { kind: 'failed'; message: string };

async function readAndValidate(file: File): Promise<ImportStep> {
  try {
    const document = parseBackupText(await file.text());
    return { kind: 'awaiting-confirmation', fileName: file.name, document };
  } catch (error) {
    return {
      kind: 'rejected',
      message: translate('dataImportRejected', [(error as Error).message]),
    };
  }
}

async function applyImport(
  database: ScreenTimeDatabase,
  document: BackupDocument,
): Promise<ImportStep> {
  try {
    await importBackup(database, document);
    return { kind: 'done', document };
  } catch (error) {
    return { kind: 'failed', message: translate('dataImportFailed', [(error as Error).message]) };
  }
}

/**
 * The import flow in two steps so the destructive write never happens by one click: choosing a
 * file validates it completely and writes nothing; only the explicit confirmation replaces data.
 */
export function useImportFlow(database: ScreenTimeDatabase) {
  const [step, setStep] = useState<ImportStep>({ kind: 'none' });

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) setStep(await readAndValidate(file));
  }

  async function confirm() {
    if (step.kind !== 'awaiting-confirmation') return;
    setStep(await applyImport(database, step.document));
  }

  return { step, chooseFile, confirm, cancel: () => setStep({ kind: 'none' }) };
}
