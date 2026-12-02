import { parseBackupDocument, type BackupDocument } from '@/schemas/backup-document';
import { readLocalValue, removeLocalValues, writeLocalValues } from '@/platform/local-storage';
import type { StoredInterval } from '@/schemas/interval';
import type { ScreenTimeDatabase } from './database';
import { CATEGORIES_STORAGE_KEY } from './category-repository';
import { EXCLUDED_HOSTNAMES_STORAGE_KEY } from './exclusion-list-repository';
import { enqueueLimitMutation, LIMITS_STORAGE_KEY } from './limit-store';
import { MONITORING_RULES_STORAGE_KEY } from './monitoring-rule-repository';
import { SETTINGS_STORAGE_KEY } from './settings-repository';

const MAXIMUM_REPORTED_ISSUES = 5;
const PREVIEW_LENGTH = 40;
const CONFIGURATION_KEYS = [
  MONITORING_RULES_STORAGE_KEY,
  CATEGORIES_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  LIMITS_STORAGE_KEY,
  EXCLUDED_HOSTNAMES_STORAGE_KEY,
];

function parseJsonText(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    const preview = JSON.stringify(text.slice(0, PREVIEW_LENGTH));
    throw new Error(`Invalid backup file: got text starting with ${preview}, expected valid JSON`);
  }
}

// A corrupted file can hold thousands of bad rows: report the first few, not all of them.
function describeIssues(issues: { path: PropertyKey[]; message: string }[]): string {
  const shown = issues.slice(0, MAXIMUM_REPORTED_ISSUES);
  const lines = shown.map(
    (issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`,
  );
  const hidden = issues.length - shown.length;
  return hidden > 0 ? `${lines.join('; ')}; and ${hidden} more` : lines.join('; ');
}

/**
 * Validates the whole backup text (JSON syntax, version, rules, categories, settings, limits,
 * exclusions, every interval and every observed bucket) and writes nothing. The thrown error names each offending value and the shape it
 * should have, so the UI can show it as is.
 *
 * @example const document = parseBackupText(await file.text())
 */
export function parseBackupText(text: string): BackupDocument {
  const result = parseBackupDocument(parseJsonText(text));
  if (result.success) return result.data;
  throw new Error(`Invalid backup file: ${describeIssues(result.error.issues)}`);
}

async function readConfigurationSnapshot(): Promise<Record<string, unknown>> {
  const entries = await Promise.all(
    CONFIGURATION_KEYS.map(async (key) => [key, await readLocalValue(key)] as const),
  );
  return Object.fromEntries(entries);
}

async function restoreConfigurationSnapshot(snapshot: Record<string, unknown>): Promise<void> {
  const absentKeys = CONFIGURATION_KEYS.filter((key) => snapshot[key] === undefined);
  const presentEntries = Object.entries(snapshot).filter(([, value]) => value !== undefined);
  await writeLocalValues(Object.fromEntries(presentEntries));
  await removeLocalValues(absentKeys);
}

// Both tables in ONE transaction: a failure on either leaves intervals and observed totals as they were.
async function replaceIntervalsAndObservedBuckets(
  database: ScreenTimeDatabase,
  document: BackupDocument,
) {
  await database.transaction('rw', database.intervals, database.observedBuckets, async () => {
    await database.intervals.clear();
    await database.observedBuckets.clear();
    await database.intervals.bulkAdd(document.intervals as StoredInterval[]);
    await database.observedBuckets.bulkAdd(document.observed);
  });
}

/**
 * Replaces ALL current data (rules, categories, settings, limits, exclusions, intervals and observed totals) with the
 * document,
 * which must already be validated by `parseBackupText`. A backup of an older format reaches here
 * already upgraded, so it replaces the current limits, exclusions and observed totals with none. Replace, not merge: merging two histories could
 * double count overlapping intervals and has no sensible answer for conflicting settings, while a
 * backup restored as it was exported is predictable.
 *
 * The platform has no transaction across IndexedDB and extension storage, so this keeps it
 * all-or-nothing as far as it can: validation happened first; the five configuration keys go in
 * one `storage.local.set` call (applied as one operation); the intervals and observed buckets are replaced in one
 * Dexie transaction (clear and add commit together or not at all). Configuration is written
 * first and a snapshot of the previous values is kept, so when the intervals transaction fails
 * (the likelier failure: large data, quota) the snapshot is restored and nothing changed.
 * Only a failure of that restore itself could leave a mix, and it is rethrown. The whole import
 * runs on the shared limits queue so a limit edit or a site removal cannot interleave with it.
 *
 * @example await importBackup(database, parseBackupText(text))
 */
export function importBackup(
  database: ScreenTimeDatabase,
  document: BackupDocument,
): Promise<void> {
  return enqueueLimitMutation(() => replaceAllData(database, document));
}

async function replaceAllData(
  database: ScreenTimeDatabase,
  document: BackupDocument,
): Promise<void> {
  const snapshot = await readConfigurationSnapshot();
  await writeLocalValues({
    [MONITORING_RULES_STORAGE_KEY]: document.monitoringRules,
    [CATEGORIES_STORAGE_KEY]: document.categories,
    [SETTINGS_STORAGE_KEY]: document.settings,
    [LIMITS_STORAGE_KEY]: document.limits,
    [EXCLUDED_HOSTNAMES_STORAGE_KEY]: document.excludedHostnames,
  });
  try {
    await replaceIntervalsAndObservedBuckets(database, document);
  } catch (error) {
    await restoreConfigurationSnapshot(snapshot);
    throw error;
  }
}
