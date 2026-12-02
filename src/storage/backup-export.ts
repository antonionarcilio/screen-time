import { BACKUP_FORMAT_VERSION, type BackupDocument } from '@/schemas/backup-document';
import type { ObservedBucket } from '@/schemas/observed-bucket';
import type { StoredInterval } from '@/schemas/interval';
import type { ScreenTimeDatabase } from './database';
import { listCategories } from './category-repository';
import { listExcludedHostnames } from './exclusion-list-repository';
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

// The compound primary key means a bucket has no row id, but pick the fields anyway so a future
// extra column can never leak into the file.
function withoutExtraFields(buckets: readonly ObservedBucket[]) {
  return buckets.map(({ day, hour, hostname, milliseconds }) => ({
    day,
    hour,
    hostname,
    milliseconds,
  }));
}

/**
 * Reads everything the user owns into one backup document: limits included, per-day overrides
 * never (a backup carries budgets, not today's temporary decisions). The exclusion list and the
 * observed totals (the sensitive part, in its own `observed` section) are included. Interval ids are dropped:
 * they are local row numbers, and import assigns fresh ones.
 *
 * @example const document = await buildBackupDocument(database)
 */
export async function buildBackupDocument(database: ScreenTimeDatabase): Promise<BackupDocument> {
  const configuration = await readConfigurationParts();
  const intervals = withoutRowIds(await database.intervals.orderBy('startedAt').toArray());
  const observed = withoutExtraFields(await database.observedBuckets.toArray());
  return { formatVersion: BACKUP_FORMAT_VERSION, ...configuration, intervals, observed };
}

async function readConfigurationParts() {
  const [monitoringRules, categories, settings, limits, excludedHostnames] = await Promise.all([
    listMonitoringRules(),
    listCategories(),
    loadSettings(),
    listLimits(),
    listExcludedHostnames(),
  ]);
  return { monitoringRules, categories, settings, limits, excludedHostnames };
}

/** The document as the text of the downloaded file (indented so a person can read it). */
export function serializeBackupDocument(document: BackupDocument): string {
  return JSON.stringify(document, null, 2);
}
