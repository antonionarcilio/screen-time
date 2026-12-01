import { BACKUP_FORMAT_VERSION, type BackupDocument } from '@/schemas/backup-document';
import type { ScreenTimeDatabase } from './database';
import { listCategories } from './category-repository';
import { listMonitoringRules } from './monitoring-rule-repository';
import { loadSettings } from './settings-repository';

/**
 * Reads everything the user owns into one backup document. Interval ids are dropped: they are
 * local row numbers, and import assigns fresh ones.
 *
 * @example const document = await buildBackupDocument(database)
 */
export async function buildBackupDocument(database: ScreenTimeDatabase): Promise<BackupDocument> {
  const [monitoringRules, categories, settings, storedIntervals] = await Promise.all([
    listMonitoringRules(),
    listCategories(),
    loadSettings(),
    database.intervals.orderBy('startedAt').toArray(),
  ]);
  const intervals = storedIntervals.map(({ hostname, startedAt, endedAt }) => ({
    hostname,
    startedAt,
    endedAt,
  }));
  return { formatVersion: BACKUP_FORMAT_VERSION, monitoringRules, categories, settings, intervals };
}

/** The document as the text of the downloaded file (indented so a person can read it). */
export function serializeBackupDocument(document: BackupDocument): string {
  return JSON.stringify(document, null, 2);
}
