import { fakeBrowser } from 'wxt/testing/fake-browser';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildBackupDocument, serializeBackupDocument } from '@/storage/backup-export';
import { listCategories } from '@/storage/category-repository';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { listExcludedHostnames } from '@/storage/exclusion-list-repository';
import { listLimits } from '@/storage/limit-store';
import { loadSettings } from '@/storage/settings-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import {
  seedBackupData,
  seedBackupLimit,
  seedObservedBackupData,
} from '@/testing/seed-backup-data';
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

async function openExportDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Export data' }));
  return screen.findByRole('dialog', { name: 'Export data' });
}

async function exportBackup(user: ReturnType<typeof userEvent.setup>) {
  const dialog = await openExportDialog(user);
  await user.click(within(dialog).getByRole('button', { name: 'Export' }));
}

describe('DataSection export', () => {
  it('downloads a versioned JSON file with the stored data and no network request', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);
    const createObjectUrl = vi.fn<(blob: Blob) => string>(() => 'blob:backup');
    URL.createObjectURL = createObjectUrl;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await exportBackup(user);

    expect(await screen.findByRole('status')).toHaveTextContent(
      /Backup downloaded as screen-time-backup-\d{4}-\d{2}-\d{2}\.json/,
    );
    const blob = createObjectUrl.mock.calls[0]![0];
    const exported = JSON.parse(await blob.text());
    expect(exported.formatVersion).toBe(3);
    expect(exported.excludedHostnames).toEqual([]);
    expect(exported.observed).toEqual([]);
    expect(exported.limits).toEqual([]);
    expect(exported.intervals).toHaveLength(2);
    expect(exported.monitoringRules[0].hostnamePattern).toBe('facebook.com');
    expect(exported.settings.idleThresholdSeconds).toBe(300);
    click.mockRestore();
  });
});

describe('DataSection export warning', () => {
  it('warns that the file holds observed browsing totals when it will', async () => {
    const { database, user } = renderSection();
    await seedObservedBackupData(database);
    await openExportDialog(user);

    expect(await screen.findByRole('note')).toHaveTextContent(
      'This file contains observed browsing totals: the hostnames you visited outside your monitored sites and the time spent on each, per hour. Do not share it carelessly.',
    );
    expect(screen.queryByText(/no observed browsing totals to export/)).not.toBeInTheDocument();
  });

  it('shows a short note instead of the warning when there is nothing observed', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);
    await openExportDialog(user);

    expect(await screen.findByText(/no observed browsing totals to export/)).toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('downloads nothing while the export dialog is cancelled', async () => {
    const { user } = renderSection();
    const createObjectUrl = vi.fn<(blob: Blob) => string>(() => 'blob:backup');
    URL.createObjectURL = createObjectUrl;
    const dialog = await openExportDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createObjectUrl).not.toHaveBeenCalled();
  });

  it('exports the observed totals in their own section', async () => {
    const { database, user } = renderSection();
    await seedObservedBackupData(database);
    const createObjectUrl = vi.fn<(blob: Blob) => string>(() => 'blob:backup');
    URL.createObjectURL = createObjectUrl;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await exportBackup(user);

    await screen.findByText(/Backup downloaded as/);
    const exported = JSON.parse(await createObjectUrl.mock.calls[0]![0].text());
    expect(exported.excludedHostnames).toEqual(['bank.example.com']);
    expect(exported.observed).toHaveLength(3);
    expect(exported.settings.monitoringMode).toBe('all');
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
    const confirmation = await screen.findByRole('dialog');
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

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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

describe('DataSection import of exclusions and observed totals', () => {
  async function observedBackupText() {
    const source = createMemoryScreenTimeDatabase();
    await seedBackupData(source);
    await seedObservedBackupData(source);
    const text = serializeBackupDocument(await buildBackupDocument(source));
    fakeBrowser.reset();
    return text;
  }

  it('states that the backup turns on monitor everything and holds observed totals', async () => {
    const text = await observedBackupText();
    const { user } = renderSection();

    await chooseBackup(user, text);

    const confirmation = await screen.findByRole('dialog');
    expect(confirmation).toHaveTextContent('This backup turns on monitor everything');
    expect(confirmation).toHaveTextContent(
      'contains observed browsing totals (3 hostname and hour totals)',
    );
  });

  it('replaces the exclusions and observed totals after confirmation', async () => {
    const text = await observedBackupText();
    const { database, user } = renderSection();
    await database.observedBuckets.add({
      day: '2020-05-05',
      hour: 1,
      hostname: 'old.com',
      milliseconds: 5,
    });

    await chooseBackup(user, text);
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Replace all data' }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent('Import complete');
    expect(await listExcludedHostnames()).toEqual(['bank.example.com']);
    expect(await database.observedBuckets.count()).toBe(3);
    expect(await loadSettings()).toMatchObject({ monitoringMode: 'all' });
  });

  it('shows no observed notes for a backup without them and empties the current ones', async () => {
    const source = createMemoryScreenTimeDatabase();
    await seedBackupData(source);
    const text = serializeBackupDocument(await buildBackupDocument(source));
    fakeBrowser.reset();
    const { database, user } = renderSection();
    await seedObservedBackupData(database);

    await chooseBackup(user, text);
    const confirmation = await screen.findByRole('dialog');
    expect(confirmation).not.toHaveTextContent('monitor everything');
    expect(confirmation).not.toHaveTextContent('observed browsing totals');
    await user.click(within(confirmation).getByRole('button', { name: 'Replace all data' }));

    await screen.findByText(/Import complete/);
    expect(await listExcludedHostnames()).toEqual([]);
    expect(await database.observedBuckets.count()).toBe(0);
  });

  it('rejects an invalid exclusion naming the value and shape, changing nothing', async () => {
    const text = (await observedBackupText()).replace(
      '"bank.example.com"',
      '"https://bank.example.com/a"',
    );
    const { database, user } = renderSection();
    await seedObservedBackupData(database);

    await chooseBackup(user, text);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Invalid excluded hostname: got "https://bank.example.com/a", expected a hostname like',
    );
    expect(await listExcludedHostnames()).toEqual(['bank.example.com']);
    expect(await database.observedBuckets.count()).toBe(3);
  });

  it('rejects a malformed bucket and an unknown version, changing nothing', async () => {
    const text = await observedBackupText();
    const { database, user } = renderSection();
    await seedObservedBackupData(database);

    await chooseBackup(user, text.replace('"hour": 0', '"hour": 99'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'got 99, expected an integer from 0 to 23',
    );
    await chooseBackup(user, text.replace('"formatVersion": 3', '"formatVersion": 9'));
    await screen.findByText(/got 9, expected one of the supported version numbers 1, 2, 3/);

    expect(await database.observedBuckets.count()).toBe(3);
    expect(await listExcludedHostnames()).toEqual(['bank.example.com']);
  });
});

describe('DataSection delete', () => {
  it('deletes all intervals only after confirmation and keeps rules, categories and settings', async () => {
    const { database, user } = renderSection();
    await seedBackupData(database);

    await user.click(screen.getByRole('button', { name: 'Delete all intervals' }));
    expect(await database.intervals.count()).toBe(2);
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, delete' }),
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

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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
    expect(await screen.findByRole('dialog')).toHaveTextContent('older than 30 days');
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
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Replace all data' }),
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

    await exportBackup(user);
    await screen.findByRole('status');

    const exported = JSON.parse(await createObjectUrl.mock.calls[0]![0].text());
    expect(exported.formatVersion).toBe(3);
    expect(exported.excludedHostnames).toEqual([]);
    expect(exported.observed).toEqual([]);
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
      excludedHostnames: undefined,
      observed: undefined,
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
      'got 9, expected one of the supported version numbers 1, 2, 3',
    );
  });
});
