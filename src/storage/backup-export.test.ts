import { backupDocumentSchema } from '@/schemas/backup-document';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { seedBackupData } from '@/testing/seed-backup-data';
import { buildBackupDocument, serializeBackupDocument } from './backup-export';

describe('backup export document', () => {
  it('is versioned and holds rules, categories, settings and intervals without row ids', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);

    const document = await buildBackupDocument(database);

    expect(document.formatVersion).toBe(1);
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
      formatVersion: 1,
      monitoringRules: [],
      categories: [],
      intervals: [],
      settings: { idleThresholdSeconds: 120, language: 'browser' },
    });
  });
});
