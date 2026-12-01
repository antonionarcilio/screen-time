import type { ScreenTimeDatabase } from '@/storage/database';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { updateSettings } from '@/storage/settings-repository';

/**
 * Fills the fake browser storage and the database with one rule, one category, a non-default
 * setting and two intervals, so tests have existing data to export, replace or keep untouched.
 *
 * @example await seedBackupData(database)
 */
export async function seedBackupData(database: ScreenTimeDatabase): Promise<void> {
  const category = await addCategory({ name: 'Social', color: '#4f46e5' });
  await addMonitoringRule({
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    enabled: true,
    categoryId: category.id,
  });
  await updateSettings({ idleThresholdSeconds: 300, theme: 'dark' });
  await addInterval(database, { hostname: 'facebook.com', startedAt: 1_000, endedAt: 61_000 });
  await addInterval(database, { hostname: 'facebook.com', startedAt: 200_000, endedAt: 260_000 });
}
