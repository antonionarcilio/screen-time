import { BACKUP_FORMAT_VERSION, type BackupDocument } from '@/schemas/backup-document';
import type { StoredInterval } from '@/schemas/interval';
import type { ScreenTimeDatabase } from './database';
import { listCategories } from './category-repository';
import { listLimits } from './limit-store';
import { listMonitoringRules } from './monitoring-rule-repository';
import { loadSettings } from './settings-repository';

function withoutRowIds(storedIntervals: readonly StoredInterval[]) {
  return storedIntervals.map(({ hostname, startedAt, endedAt }) => ({
    hostname,
    startedAt,
    endedAt,
  }));
}

/**
 * Reads everything the user owns into one backup document: limits included, per-day overrides
 * never (a backup carries budgets, not today's temporary decisions). Interval ids are dropped:
 * they are local row numbers, and import assigns fresh ones.
 *
 * @example const document = await buildBackupDocument(database)
 */
export async function buildBackupDocument(database: ScreenTimeDatabase): Promise<BackupDocument> {
  const [monitoringRules, categories, settings, limits, storedIntervals] = await Promise.all([
    listMonitoringRules(),
    listCategories(),
    loadSettings(),
    listLimits(),
    database.intervals.orderBy('startedAt').toArray(),
  ]);
  const intervals = withoutRowIds(storedIntervals);
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    monitoringRules,
    categories,
    settings,
    limits,
    intervals,
  };
}

/** The document as the text of the downloaded file (indented so a person can read it). */
export function serializeBackupDocument(document: BackupDocument): string {
  return JSON.stringify(document, null, 2);
}
