import { backupDocumentSchema } from '@/schemas/backup-document';
import { addObservedSpan } from './observed-bucket-repository';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { seedBackupData, seedBackupLimit } from '@/testing/seed-backup-data';
import { buildBackupDocument, serializeBackupDocument } from './backup-export';

describe('backup export document', () => {
  it('is versioned and holds rules, categories, settings and intervals without row ids', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);

    const document = await buildBackupDocument(database);

    expect(document.formatVersion).toBe(2);
    expect(document.monitoringRules).toHaveLength(1);
    expect(document.categories).toHaveLength(1);
    expect(document.settings).toMatchObject({ idleThresholdSeconds: 300, theme: 'dark' });
    expect(document.intervals).toEqual([
      { hostname: 'facebook.com', startedAt: 1_000, endedAt: 61_000 },
      { hostname: 'facebook.com', startedAt: 200_000, endedAt: 260_000 },
    ]);
  });

  it('is a valid import file once serialized', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);
    const text = serializeBackupDocument(await buildBackupDocument(database));

    expect(backupDocumentSchema.safeParse(JSON.parse(text)).success).toBe(true);
  });

  it('exports an empty database as defaults and empty lists', async () => {
    const document = await buildBackupDocument(createMemoryScreenTimeDatabase());

    expect(document).toMatchObject({
      formatVersion: 2,
      limits: [],
      monitoringRules: [],
      categories: [],
      intervals: [],
      settings: { idleThresholdSeconds: 120, language: 'browser' },
    });
  });

  it('includes the limits and nothing but the known sections (no per-day overrides)', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);
    await seedBackupLimit();

    const document = await buildBackupDocument(database);

    expect(document.limits).toEqual([
      expect.objectContaining({ allowanceMinutes: 45, mode: 'soft', extraMinutes: 10 }),
    ]);
    expect(Object.keys(document).sort()).toEqual(
      ['categories', 'formatVersion', 'intervals', 'limits', 'monitoringRules', 'settings'].sort(),
    );
    expect(
      backupDocumentSchema.safeParse(JSON.parse(serializeBackupDocument(document))).success,
    ).toBe(true);
  });

  it('contains no observed buckets: the backup of observed totals is a separate, later feature', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);
    await addObservedSpan(
      database,
      { hostname: 'reddit.com', startedAt: 0, endedAt: 60_000 },
      'UTC',
    );

    const text = serializeBackupDocument(await buildBackupDocument(database));

    expect(text).not.toContain('reddit.com');
    expect(Object.keys(JSON.parse(text)).sort()).toEqual([
      'categories',
      'formatVersion',
      'intervals',
      'limits',
      'monitoringRules',
      'settings',
    ]);
  });
});
