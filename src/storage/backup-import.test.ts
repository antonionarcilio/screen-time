import { fakeBrowser } from 'wxt/testing/fake-browser';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import {
  seedBackupData,
  seedBackupLimit,
  seedObservedBackupData,
} from '@/testing/seed-backup-data';
import { buildBackupDocument, serializeBackupDocument } from './backup-export';
import { importBackup, parseBackupText } from './backup-import';
import { listExcludedHostnames } from './exclusion-list-repository';
import { listCategories } from './category-repository';
import { listLimits } from './limit-store';
import { listMonitoringRules } from './monitoring-rule-repository';
import { loadSettings } from './settings-repository';

async function exportedText(withLimits = false) {
  const source = createMemoryScreenTimeDatabase();
  await seedBackupData(source);
  if (withLimits) await seedBackupLimit();
  return serializeBackupDocument(await buildBackupDocument(source));
}

function withChange(text: string, change: (document: Record<string, unknown>) => void): string {
  const document = JSON.parse(text);
  change(document);
  return JSON.stringify(document);
}

describe('backup import validation', () => {
  it('accepts an exported document', async () => {
    const document = parseBackupText(await exportedText());
    expect(document.intervals).toHaveLength(2);
  });

  it.each([
    [
      'text that is not JSON',
      'not json at all',
      'got text starting with "not json at all", expected valid JSON',
    ],
    ['a JSON value that is not an object', '[1, 2]', 'expected a JSON object with formatVersion'],
  ])('rejects %s naming the value and the shape', (_label, text, message) => {
    expect(() => parseBackupText(text)).toThrow(message);
  });

  it.each([
    [
      'an unknown format version',
      (d: Record<string, unknown>) => (d.formatVersion = 5),
      'got 5, expected one of the supported version numbers 1, 2, 3, 4',
    ],
    ['a missing section', (d: Record<string, unknown>) => delete d.intervals, 'backup intervals'],
    ['an extra field', (d: Record<string, unknown>) => (d.extra = true), 'extra'],
    [
      'an invalid hostname in an interval',
      (d: Record<string, unknown>) =>
        ((d.intervals as { hostname: string }[])[0]!.hostname = 'https://x.com/a'),
      'got "https://x.com/a"',
    ],
    [
      'an interval ending before it starts',
      (d: Record<string, unknown>) => ((d.intervals as { endedAt: number }[])[0]!.endedAt = 5),
      'got start 1000 and end 5',
    ],
    [
      'an invalid idle threshold',
      (d: Record<string, unknown>) =>
        ((d.settings as { idleThresholdSeconds: number }).idleThresholdSeconds = 3),
      'got 3, expected an integer number of seconds from 15 to 86400',
    ],
    [
      'an unknown monitoring mode',
      (d: Record<string, unknown>) =>
        ((d.settings as { monitoringMode: string }).monitoringMode = 'everything'),
      'got "everything"',
    ],
    [
      'an invalid category color',
      (d: Record<string, unknown>) => ((d.categories as { color: string }[])[0]!.color = 'red'),
      'got "red"',
    ],
    [
      'a duplicated rule',
      (d: Record<string, unknown>) =>
        (d.monitoringRules as unknown[]).push((d.monitoringRules as unknown[])[0]),
      'Duplicate monitoring rule: got "facebook.com"',
    ],
  ])('rejects %s', async (_label, change, message) => {
    const text = withChange(await exportedText(), change);
    expect(() => parseBackupText(text)).toThrow(message);
  });

  it('rejects a version-2 file without the limits section', async () => {
    const text = withChange(await exportedText(), (d) => delete d.limits);
    expect(() => parseBackupText(text)).toThrow('limits');
  });

  it('reports only the first issues of a badly corrupted file', async () => {
    const text = withChange(await exportedText(), (document) => {
      document.intervals = Array.from({ length: 20 }, () => ({ hostname: 'BAD HOST' }));
    });
    expect(() => parseBackupText(text)).toThrow(/and \d+ more/);
  });
});

describe('backup import', () => {
  it('replaces everything that exists with the document', async () => {
    const document = parseBackupText(await exportedText());
    const target = createMemoryScreenTimeDatabase();
    await target.intervals.add({ hostname: 'old.com', startedAt: 9, endedAt: 99_999 } as never);

    await importBackup(target, document);

    expect((await target.intervals.toArray()).map(({ hostname }) => hostname)).toEqual([
      'facebook.com',
      'facebook.com',
    ]);
    expect(await listMonitoringRules()).toHaveLength(1);
    expect(await listCategories()).toHaveLength(1);
    expect(await loadSettings()).toMatchObject({ idleThresholdSeconds: 300, theme: 'dark' });
  });

  it('restores the previous configuration when the intervals cannot be written', async () => {
    const document = parseBackupText(await exportedText());
    // The export seeded the shared fake storage; start the target from its own fresh data.
    fakeBrowser.reset();
    const target = createMemoryScreenTimeDatabase();
    await seedBackupData(target);
    const before = { rules: await listMonitoringRules(), settings: await loadSettings() };
    const emptyDocument = {
      ...document,
      monitoringRules: [],
      settings: { ...document.settings, theme: 'light' as const },
    };
    // Duplicate primary keys make the Dexie transaction abort after the configuration was written.
    const failing = {
      ...emptyDocument,
      intervals: [
        { id: 1, ...document.intervals[0] },
        { id: 1, ...document.intervals[0] },
      ],
    };

    await expect(importBackup(target, failing as never)).rejects.toThrow();

    expect(await listMonitoringRules()).toEqual(before.rules);
    expect(await loadSettings()).toEqual(before.settings);
    expect(await target.intervals.count()).toBe(2);
  });
});

type LimitRow = { target: { kind: string; id: string }; allowanceMinutes: number };

function firstLimit(document: Record<string, unknown>): LimitRow {
  return (document.limits as LimitRow[])[0]!;
}

describe('backup import validation of limits', () => {
  it('accepts a file with limits', async () => {
    expect(parseBackupText(await exportedText(true)).limits).toHaveLength(1);
  });

  it.each([
    [
      'an allowance out of range',
      (d: Record<string, unknown>) => (firstLimit(d).allowanceMinutes = 0),
      'got 0, expected a whole number of minutes from 1 to 1440',
    ],
    [
      'a duplicate target',
      (d: Record<string, unknown>) => {
        const limit = { ...firstLimit(d), id: 'other-id' };
        (d.limits as unknown[]).push(limit);
      },
      'Duplicate limit target',
    ],
    [
      'a limit whose site is not in the file',
      (d: Record<string, unknown>) => (firstLimit(d).target.id = 'missing-rule'),
      'got monitored site id "missing-rule", expected the id of a monitored site in this backup',
    ],
    [
      'a limit whose category is not in the file',
      (d: Record<string, unknown>) => (firstLimit(d).target = { kind: 'category', id: 'nope' }),
      'got category id "nope", expected the id of a category in this backup',
    ],
  ])('rejects %s', async (_label, change, message) => {
    const text = withChange(await exportedText(true), change);
    expect(() => parseBackupText(text)).toThrow(message);
  });

  it('upgrades a version-1 file to the current shape with no limits', async () => {
    const text = withChange(await exportedText(), (d) => {
      d.formatVersion = 1;
      delete d.limits;
      delete d.excludedHostnames;
      delete d.observed;
    });
    expect(parseBackupText(text)).toMatchObject({
      formatVersion: 4,
      limits: [],
      excludedHostnames: [],
      observed: [],
    });
  });

  it('rejects a version-1 file that carries limits', async () => {
    const text = withChange(await exportedText(true), (d) => (d.formatVersion = 1));
    expect(() => parseBackupText(text)).toThrow('limits');
  });
});

describe('backup import of limits', () => {
  it('replaces the current limits with the ones in the file', async () => {
    const document = parseBackupText(await exportedText(true));
    fakeBrowser.reset();
    const target = createMemoryScreenTimeDatabase();
    await seedBackupData(target);
    await seedBackupLimit();
    const previous = await listLimits();

    await importBackup(target, document);

    expect(await listLimits()).toEqual(document.limits);
    expect(await listLimits()).not.toEqual(previous);
  });

  it('leaves no limits when the file is of the previous version', async () => {
    const text = withChange(await exportedText(), (d) => {
      d.formatVersion = 1;
      delete d.limits;
      delete d.excludedHostnames;
      delete d.observed;
    });
    fakeBrowser.reset();
    const target = createMemoryScreenTimeDatabase();
    await seedBackupData(target);
    await seedBackupLimit();

    await importBackup(target, parseBackupText(text));

    expect(await listLimits()).toEqual([]);
  });

  it('restores the previous limits when the intervals cannot be written', async () => {
    const document = parseBackupText(await exportedText(true));
    fakeBrowser.reset();
    const target = createMemoryScreenTimeDatabase();
    await seedBackupData(target);
    await seedBackupLimit();
    const before = await listLimits();
    const failing = {
      ...document,
      limits: [],
      intervals: [
        { id: 1, ...document.intervals[0] },
        { id: 1, ...document.intervals[0] },
      ],
    };

    await expect(importBackup(target, failing as never)).rejects.toThrow();

    expect(await listLimits()).toEqual(before);
  });
});

async function observedExportedText() {
  const source = createMemoryScreenTimeDatabase();
  await seedBackupData(source);
  await seedObservedBackupData(source);
  return serializeBackupDocument(await buildBackupDocument(source));
}

describe('backup import of exclusions and observed totals', () => {
  it('accepts a version-4 file with both parts', async () => {
    const document = parseBackupText(await observedExportedText());
    expect(document.excludedHostnames).toEqual(['bank.example.com']);
    expect(document.observed).toHaveLength(3);
    expect(document.settings.monitoringMode).toBe('all');
  });

  it('keeps the warning minutes of a limit through export and import', async () => {
    const document = parseBackupText(await exportedText(true));
    expect(document.limits[0]).toMatchObject({ warningMinutes: 10 });
  });

  it('upgrades a version-3 file, whose limits have no warning minutes, to the current shape', async () => {
    const text = withChange(await exportedText(true), (d) => {
      d.formatVersion = 3;
      delete (d.limits as Record<string, unknown>[])[0]!.warningMinutes;
    });
    const document = parseBackupText(text);
    expect(document).toMatchObject({ formatVersion: 4, limits: [{ allowanceMinutes: 45 }] });
    expect('warningMinutes' in document.limits[0]!).toBe(false);
  });

  it('upgrades a version-2 file to empty exclusions and no observed totals', async () => {
    const text = withChange(await exportedText(true), (d) => {
      d.formatVersion = 2;
      delete d.excludedHostnames;
      delete d.observed;
    });
    expect(parseBackupText(text)).toMatchObject({ excludedHostnames: [], observed: [] });
  });

  it('rejects a version-2 file that carries the version-3 and 4 sections', async () => {
    const text = withChange(await exportedText(), (d) => (d.formatVersion = 2));
    expect(() => parseBackupText(text)).toThrow('excludedHostnames');
  });

  it.each([
    [
      'a bad hostname in the exclusions',
      (d: Record<string, unknown>) => (d.excludedHostnames = ['https://x.com/a']),
      'Invalid excluded hostname: got "https://x.com/a", expected a hostname like',
    ],
    [
      'a repeated exclusion',
      (d: Record<string, unknown>) => (d.excludedHostnames = ['a.com', 'A.com']),
      'Duplicate excluded hostname: got "a.com"',
    ],
    [
      'a malformed bucket hour',
      (d: Record<string, unknown>) => ((d.observed as { hour: number }[])[0]!.hour = 24),
      'Invalid observed bucket hour: got 24, expected an integer from 0 to 23',
    ],
    [
      'a bucket with a row id',
      (d: Record<string, unknown>) => ((d.observed as { id?: number }[])[0]!.id = 1),
      'observed.0',
    ],
    [
      'a bucket with a fake day',
      (d: Record<string, unknown>) => ((d.observed as { day: string }[])[0]!.day = '2026-02-31'),
      'got "2026-02-31"',
    ],
    [
      'a duplicated bucket',
      (d: Record<string, unknown>) => (d.observed as unknown[]).push((d.observed as unknown[])[0]),
      'Duplicate observed bucket: got day "1970-01-01", hour 0 and hostname "reddit.com" twice',
    ],
    [
      'an observed section that is not a list',
      (d: Record<string, unknown>) => (d.observed = {}),
      'Invalid backup observed totals: got {}, expected a list of observed buckets',
    ],
  ])('rejects %s', async (_label, change, message) => {
    const text = withChange(await observedExportedText(), change);
    expect(() => parseBackupText(text)).toThrow(message);
  });
});

describe('backup import replaces exclusions and observed totals', () => {
  it('replaces the current exclusions and buckets with the file ones', async () => {
    const document = parseBackupText(await observedExportedText());
    fakeBrowser.reset();
    const target = createMemoryScreenTimeDatabase();
    await seedObservedBackupData(target);
    await target.observedBuckets.add({
      day: '2020-05-05',
      hour: 1,
      hostname: 'old.com',
      milliseconds: 5,
    });

    await importBackup(target, { ...document, excludedHostnames: ['other.example.com'] });

    expect(await listExcludedHostnames()).toEqual(['other.example.com']);
    expect((await target.observedBuckets.toArray()).map(({ hostname }) => hostname).sort()).toEqual(
      ['news.example.org', 'reddit.com', 'reddit.com'],
    );
  });

  it('clears exclusions and buckets when the backup has none', async () => {
    const document = parseBackupText(await exportedText());
    fakeBrowser.reset();
    const target = createMemoryScreenTimeDatabase();
    await seedObservedBackupData(target);

    await importBackup(target, document);

    expect(await listExcludedHostnames()).toEqual([]);
    expect(await target.observedBuckets.count()).toBe(0);
  });

  it('rolls everything back when the buckets cannot be written', async () => {
    const document = parseBackupText(await observedExportedText());
    fakeBrowser.reset();
    const target = createMemoryScreenTimeDatabase();
    await seedBackupData(target);
    await seedObservedBackupData(target);
    const bucketsBefore = await target.observedBuckets.toArray();
    const duplicated = { ...document, observed: [document.observed[0]!, document.observed[0]!] };

    await expect(importBackup(target, duplicated)).rejects.toThrow();

    expect(await listExcludedHostnames()).toEqual(['bank.example.com']);
    expect(await loadSettings()).toMatchObject({ monitoringMode: 'all', theme: 'dark' });
    expect(await target.intervals.count()).toBe(2);
    expect(await target.observedBuckets.toArray()).toEqual(bucketsBefore);
  });
});
