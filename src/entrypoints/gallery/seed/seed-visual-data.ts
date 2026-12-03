import { importBackup, parseBackupText } from '@/storage/backup-import';
import { BACKUP_FORMAT_VERSION } from '@/schemas/backup-document';
import { openScreenTimeDatabase } from '@/storage/database';
import { SEEDING_CODE_MARKER } from '@/testing/gallery-leak-check';
import { buildVisualConfiguration } from './visual-configuration';
import { buildVisualIntervals, buildVisualObservedBuckets } from './visual-recorded-time';

/** The seed as the text of a backup file, so it goes through the same validation as a real import. */
export function buildVisualBackupText(): string {
  return JSON.stringify({
    formatVersion: BACKUP_FORMAT_VERSION,
    ...buildVisualConfiguration(),
    intervals: buildVisualIntervals(),
    observed: buildVisualObservedBuckets(),
  });
}

/**
 * Replaces every stored datum with the realistic visual seed, through the real backup import path
 * (`parseBackupText` then `importBackup`). Called from the gallery page only, never from the product.
 * Leaves `SEEDING_CODE_MARKER` on the page root, which tells the specs the seed is in AND keeps the
 * marker in the bundle, so the production-absence check has something real to look for.
 *
 * @example await seedVisualData()
 */
export async function seedVisualData(): Promise<void> {
  await importBackup(openScreenTimeDatabase(), parseBackupText(buildVisualBackupText()));
  document.documentElement.dataset.visualSeed = SEEDING_CODE_MARKER;
}
