import { fakeBrowser } from 'wxt/testing/fake-browser';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildBackupDocument, serializeBackupDocument } from '@/storage/backup-export';
import { listCategories } from '@/storage/category-repository';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { listLimits } from '@/storage/limit-store';
import { loadSettings } from '@/storage/settings-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { seedBackupData, seedBackupLimit } from '@/testing/seed-backup-data';
import { DataSection } from './DataSection';

const DAY = 86_400_000;

function renderSection() {
  installEnglishTranslations();
  const database = createMemoryScreenTimeDatabase();
  const user = userEvent.setup();
  render(<DataSection database={database} />);
  return { database, user };
}

function backupFile(text: string) {
  return new File([text], 'backup.json', { type: 'application/json' });
}

async function chooseBackup(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.upload(screen.getByLabelText('Backup file (JSON)'), backupFile(text));
}

describe('DataSection export', () => {
  it('downloads a versioned JSON file with the stored data and no network request', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);
    const createObjectUrl = vi.fn<(blob: Blob) => string>(() => 'blob:backup');
    URL.createObjectURL = createObjectUrl;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await user.click(screen.getByRole('button', { name: 'Export data' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      /Backup downloaded as screen-time-backup-\d{4}-\d{2}-\d{2}\.json/,
    );
    const blob = createObjectUrl.mock.calls[0]![0];
    const exported = JSON.parse(await blob.text());
    expect(exported.formatVersion).toBe(2);
    expect(exported.limits).toEqual([]);
    expect(exported.intervals).toHaveLength(2);
    expect(exported.monitoringRules[0].hostnamePattern).toBe('facebook.com');
    expect(exported.settings.idleThresholdSeconds).toBe(300);
    click.mockRestore();
  });
});

describe('DataSection import', () => {
  async function exportedFromElsewhere() {
    const source = createMemoryScreenTimeDatabase();
    await seedBackupData(source);
    const text = serializeBackupDocument(await buildBackupDocument(source));
    // The file comes from "another browser": its seed must not leak into this one's storage.
    fakeBrowser.reset();
    return text;
  }

  it('replaces the existing data only after confirmation', async () => {
    const text = await exportedFromElsewhere();
    const { database, user } = renderSection();
    await database.intervals.add({ hostname: 'old.com', startedAt: 1, endedAt: 9_999 } as never);

    await chooseBackup(user, text);
    const confirmation = await screen.findByRole('group');
    expect(confirmation).toHaveTextContent(
      'Replace ALL current data with the contents of "backup.json" (1 sites, 1 categories, 2 intervals)',
    );
    expect((await database.intervals.toArray())[0]!.hostname).toBe('old.com');

    await user.click(within(confirmation).getByRole('button', { name: 'Replace all data' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      '1 sites, 1 categories and 2 intervals restored',
    );
    expect((await database.intervals.toArray()).map(({ hostname }) => hostname)).toEqual([
      'facebook.com',
      'facebook.com',
    ]);
    expect(await listMonitoringRules()).toHaveLength(1);
    expect(await listCategories()).toHaveLength(1);
    expect(await loadSettings()).toMatchObject({ idleThresholdSeconds: 300 });
  });

  it('keeps the existing data when the confirmation is cancelled', async () => {
    const text = await exportedFromElsewhere();
    const { database, user } = renderSection();
    await database.intervals.add({ hostname: 'old.com', startedAt: 1, endedAt: 9_999 } as never);

    await chooseBackup(user, text);
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(await database.intervals.count()).toBe(1);
    expect(await listMonitoringRules()).toEqual([]);
  });

  it('rejects an invalid file naming the value and expected shape, changing nothing', async () => {
    const text = await exportedFromElsewhere();
    const { database, user } = renderSection();
    await seedBackupData(database);
    const corrupted = text.replace(
      '"hostname": "facebook.com"',
      '"hostname": "https://x.com/a?b=1"',
    );

    await chooseBackup(user, corrupted);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Import rejected, nothing was changed.');
    expect(alert).toHaveTextContent('got "https://x.com/a?b=1"');
    expect(alert).toHaveTextContent('expected a normalized hostname like "facebook.com"');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(await database.intervals.count()).toBe(2);
    expect(await loadSettings()).toMatchObject({ idleThresholdSeconds: 300 });
  });

  it('rejects a file that is not JSON', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);

    await chooseBackup(user, '{"formatVersion": 1,');

    expect(await screen.findByRole('alert')).toHaveTextContent('expected valid JSON');
    expect(await database.intervals.count()).toBe(2);
  });
});

describe('DataSection delete', () => {
  it('deletes all intervals only after confirmation and keeps rules, categories and settings', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);

    await user.click(screen.getByRole('button', { name: 'Delete all intervals' }));
    expect(await database.intervals.count()).toBe(2);
    await user.click(
      within(screen.getByRole('group')).getByRole('button', { name: 'Yes, delete' }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted 2 intervals.');
    expect(await database.intervals.count()).toBe(0);
    expect(await listMonitoringRules()).toHaveLength(1);
    expect(await listCategories()).toHaveLength(1);
    expect(await loadSettings()).toMatchObject({ idleThresholdSeconds: 300 });
  });

  it('deletes nothing when the confirmation is cancelled', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);

    await user.click(screen.getByRole('button', { name: 'Delete all intervals' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(await database.intervals.count()).toBe(2);
  });

  it('deletes only intervals older than N days after confirmation', async () => {
    const { database, user } = renderSection();
    const now = Date.now();
    await database.intervals.bulkAdd([
      { hostname: 'facebook.com', startedAt: now - 40 * DAY, endedAt: now - 40 * DAY + 60_000 },
      { hostname: 'facebook.com', startedAt: now - 5 * DAY, endedAt: now - 5 * DAY + 60_000 },
    ] as never[]);

    await user.type(screen.getByLabelText('Delete intervals older than (days)'), '30');
    await user.click(screen.getByRole('button', { name: 'Delete older intervals' }));
    expect(await screen.findByRole('group')).toHaveTextContent('older than 30 days');
    expect(await database.intervals.count()).toBe(2);
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted 1 intervals.');
    expect(await database.intervals.count()).toBe(1);
  });

  it.each(['0', '-5', '1.5', 'abc', ''])(
    'rejects %j days without asking to confirm or deleting',
    async (typed) => {
      const { database, user } = renderSection();
      await seedBackupData(database);

      if (typed !== '')
        await user.type(screen.getByLabelText('Delete intervals older than (days)'), typed);
      await user.click(screen.getByRole('button', { name: 'Delete older intervals' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        `"${typed}" is not a valid number of days`,
      );
      expect(screen.queryByRole('group')).not.toBeInTheDocument();
      expect(await database.intervals.count()).toBe(2);
    },
  );
});

describe('DataSection backup with limits', () => {
  async function exportedFileText(withLimit: boolean) {
    const source = createMemoryScreenTimeDatabase();
    await seedBackupData(source);
    if (withLimit) await seedBackupLimit();
    const text = serializeBackupDocument(await buildBackupDocument(source));
    fakeBrowser.reset();
    return text;
  }

  async function confirmReplace(user: ReturnType<typeof userEvent.setup>) {
    await user.click(
      within(await screen.findByRole('group')).getByRole('button', { name: 'Replace all data' }),
    );
    await screen.findByRole('status');
  }

  it('exports the limits and no per-day overrides', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);
    await seedBackupLimit();
    const createObjectUrl = vi.fn<(blob: Blob) => string>(() => 'blob:backup');
    URL.createObjectURL = createObjectUrl;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await user.click(screen.getByRole('button', { name: 'Export data' }));
    await screen.findByRole('status');

    const exported = JSON.parse(await createObjectUrl.mock.calls[0]![0].text());
    expect(exported.formatVersion).toBe(2);
    expect(exported.limits).toHaveLength(1);
    expect(exported.limits[0]).toMatchObject({ allowanceMinutes: 45, mode: 'soft' });
    expect(JSON.stringify(exported)).not.toMatch(/override/i);
    click.mockRestore();
  });

  it('replaces the current limits with the limits of the file', async () => {
    const text = await exportedFileText(true);
    const { database, user } = renderSection();
    await seedBackupData(database);
    await seedBackupLimit();
    const previous = await listLimits();

    await chooseBackup(user, text);
    await confirmReplace(user);

    const restored = await listLimits();
    expect(restored).toHaveLength(1);
    expect(restored).not.toEqual(previous);
  });

  it('restores a previous-version backup and leaves no limits', async () => {
    const text = JSON.stringify({
      ...JSON.parse(await exportedFileText(false)),
      formatVersion: 1,
      limits: undefined,
    });
    const { database, user } = renderSection();
    await seedBackupData(database);
    await seedBackupLimit();

    await chooseBackup(user, text);
    await confirmReplace(user);

    expect(await listLimits()).toEqual([]);
    expect(await listMonitoringRules()).toHaveLength(1);
  });

  it.each([
    [
      'a bad allowance',
      (limit: { allowanceMinutes: number }) => (limit.allowanceMinutes = 5000),
      'got 5000, expected a whole number of minutes from 1 to 1440',
    ],
    [
      'a dangling target',
      (limit: { target: { id: string } }) => (limit.target.id = 'gone'),
      'got monitored site id "gone", expected the id of a monitored site in this backup',
    ],
  ])('rejects a file with %s and changes nothing', async (_label, change, message) => {
    const document = JSON.parse(await exportedFileText(true));
    change(document.limits[0]);
    const { database, user } = renderSection();
    await seedBackupData(database);
    await seedBackupLimit();
    const before = await listLimits();

    await chooseBackup(user, JSON.stringify(document));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(await listLimits()).toEqual(before);
    expect(await database.intervals.count()).toBe(2);
  });

  it('rejects an unknown format version naming the supported ones', async () => {
    const document = JSON.parse(await exportedFileText(true));
    document.formatVersion = 9;
    const { user } = renderSection();

    await chooseBackup(user, JSON.stringify(document));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'got 9, expected one of the supported version numbers 1, 2',
    );
  });
});
