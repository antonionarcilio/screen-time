import { backupDocumentSchema } from '@/schemas/backup-document';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import {
  seedBackupData,
  seedBackupLimit,
  seedObservedBackupData,
} from '@/testing/seed-backup-data';
import { buildBackupDocument, serializeBackupDocument } from './backup-export';

describe('backup export document', () => {
  it('is versioned and holds rules, categories, settings and intervals without row ids', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);

    const document = await buildBackupDocument(database);

    expect(document.formatVersion).toBe(3);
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
      formatVersion: 3,
      excludedHostnames: [],
      observed: [],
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
      [
        'categories',
        'excludedHostnames',
        'formatVersion',
        'intervals',
        'limits',
        'monitoringRules',
        'observed',
        'settings',
      ].sort(),
    );
    expect(
      backupDocumentSchema.safeParse(JSON.parse(serializeBackupDocument(document))).success,
    ).toBe(true);
  });

  it('puts the exclusions, the new settings and the observed totals in the document', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);
    await seedObservedBackupData(database);

    const document = await buildBackupDocument(database);

    expect(document.excludedHostnames).toEqual(['bank.example.com']);
    expect(document.settings).toMatchObject({
      monitoringMode: 'all',
      observedRetentionDays: 30,
      countFullscreenAsActivity: false,
    });
    expect(document.observed).toEqual([
      { day: '1970-01-01', hour: 0, hostname: 'reddit.com', milliseconds: 3_600_000 },
      { day: '1970-01-01', hour: 1, hostname: 'reddit.com', milliseconds: 1_800_000 },
      { day: '1970-01-02', hour: 6, hostname: 'news.example.org', milliseconds: 60_000 },
    ]);
  });

  it('keeps observed hostnames only inside the separate observed section', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);
    await seedObservedBackupData(database);

    const parsed = JSON.parse(serializeBackupDocument(await buildBackupDocument(database)));
    const { observed, ...everythingElse } = parsed;

    expect(JSON.stringify(observed)).toContain('reddit.com');
    expect(JSON.stringify(everythingElse)).not.toContain('reddit.com');
    expect(backupDocumentSchema.safeParse(parsed).success).toBe(true);
  });
});
