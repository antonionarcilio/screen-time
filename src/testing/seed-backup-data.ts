import type { ScreenTimeDatabase } from '@/storage/database';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
import { addExcludedHostname } from '@/storage/exclusion-list-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { addLimit } from '@/storage/limit-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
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

/**
 * Adds one soft limit on the seeded site (call after `seedBackupData`), for tests that need a
 * backup with limits.
 *
 * @example await seedBackupLimit()
 */
export async function seedBackupLimit(): Promise<void> {
  const [rule] = await listMonitoringRules();
  await addLimit({
    target: { kind: 'rule', id: rule!.id },
    allowanceMinutes: 45,
    mode: 'soft',
    extraMinutes: 10,
    warningMinutes: 10,
    enabled: true,
  });
}

/**
 * Adds one excluded site, monitor-everything settings and observed time on two hostnames (three
 * hour buckets in UTC), for tests that need a backup with the observed parts.
 *
 * @example await seedObservedBackupData(database)
 */
export async function seedObservedBackupData(database: ScreenTimeDatabase): Promise<void> {
  await addExcludedHostname('bank.example.com');
  await updateSettings({ monitoringMode: 'all', observedRetentionDays: 30 });
  const hour = 3_600_000;
  await addObservedSpan(
    database,
    { hostname: 'reddit.com', startedAt: 0, endedAt: 90 * 60_000 },
    'UTC',
  );
  await addObservedSpan(
    database,
    { hostname: 'news.example.org', startedAt: hour * 30, endedAt: hour * 30 + 60_000 },
    'UTC',
  );
}
