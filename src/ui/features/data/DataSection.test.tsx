import { fakeBrowser } from 'wxt/testing/fake-browser';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildBackupDocument, serializeBackupDocument } from '@/storage/backup-export';
import { listCategories } from '@/storage/category-repository';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { loadSettings } from '@/storage/settings-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { seedBackupData } from '@/testing/seed-backup-data';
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
    expect(exported.formatVersion).toBe(1);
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
