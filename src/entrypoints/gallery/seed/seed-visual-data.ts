import { importBackup, parseBackupText } from '@/storage/backup-import';
import { BACKUP_FORMAT_VERSION } from '@/schemas/backup-document';
import { openScreenTimeDatabase } from '@/storage/database';
import { recordLimitOverride } from '@/storage/limit-override-repository';
import { SEEDING_CODE_MARKER } from '@/testing/gallery-leak-check';
import { INSTAGRAM_LIMIT_ID } from './visual-ids';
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

/** Earlier days on which the Instagram limit was exceeded and extra minutes were taken. */
const VISUAL_EXTRA_MINUTE_DAYS = ['2026-03-06', '2026-03-08', '2026-03-09'];

/** Records the extra-minute decisions through the real repository, oldest day first. */
async function seedVisualOverrides(): Promise<void> {
  for (const day of VISUAL_EXTRA_MINUTE_DAYS) {
    await recordLimitOverride({ limitId: INSTAGRAM_LIMIT_ID, day, kind: 'extra-minutes' });
  }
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
  await seedVisualOverrides();
  document.documentElement.dataset.visualSeed = SEEDING_CODE_MARKER;
}
