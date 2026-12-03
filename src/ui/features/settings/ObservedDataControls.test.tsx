import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { addInterval } from '@/storage/interval-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { loadSettings, updateSettings } from '@/storage/settings-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { PreferencesBoundary } from '@/ui/PreferencesBoundary';
import { SettingsSection } from './SettingsSection';

const NINE = Date.UTC(2026, 0, 15, 9);
const SWITCH_NAME = 'Monitor every site, including sites outside my list';

async function renderWithObservedData(mode: 'all' | 'allowlist' = 'all') {
  installEnglishTranslations();
  await updateSettings({ monitoringMode: mode });
  const database = createMemoryScreenTimeDatabase();
  await addObservedSpan(
    database,
    { hostname: 'reddit.com', startedAt: NINE, endedAt: NINE + 60_000 },
    'UTC',
  );
  await addInterval(database, {
    hostname: 'facebook.com',
    startedAt: NINE,
    endedAt: NINE + 60_000,
  });
  render(
    <PreferencesBoundary>
      <SettingsSection database={database} />
    </PreferencesBoundary>,
  );
  return { database, toggle: await screen.findByRole('switch', { name: SWITCH_NAME }) };
}

// Seam 2: the retention field, the delete-all confirmation and the off question, over stored data.
describe('Settings observed data controls', () => {
  it('shows the default retention and saves a new one, keeping the other settings', async () => {
    const user = userEvent.setup();
    await updateSettings({ theme: 'dark' });
    await renderWithObservedData();
    const field = await screen.findByLabelText('Keep observed data for (days)');
    expect(field).toHaveValue('90');

    await user.clear(field);
    await user.type(field, '30');
    await user.click(screen.getByRole('button', { name: 'Save retention' }));

    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ observedRetentionDays: 30, theme: 'dark' }),
    );
  });

  it.each(['0', '-5', '1.5', 'abc', ''])(
    'rejects the retention "%s" naming it and saves nothing',
    async (typed) => {
      const user = userEvent.setup();
      await renderWithObservedData();
      const field = await screen.findByLabelText('Keep observed data for (days)');

      await user.clear(field);
      if (typed) await user.type(field, typed);
      await user.click(screen.getByRole('button', { name: 'Save retention' }));

      expect(
        await screen.findByText(new RegExp(`"${typed}" is not a valid retention`)),
      ).toBeVisible();
      expect((await loadSettings()).observedRetentionDays).toBe(90);
    },
  );

  it('delete-all asks first, then clears only the observed totals', async () => {
    const user = userEvent.setup();
    const { database } = await renderWithObservedData();

    await user.click(await screen.findByRole('button', { name: 'Delete all observed data' }));
    const panel = await screen.findByRole('dialog', { name: /Delete all observed data\?/ });
    expect(await database.observedBuckets.count()).toBe(1);
    await user.click(within(panel).getByRole('button', { name: /Yes, delete all/ }));

    await vi.waitFor(async () => expect(await database.observedBuckets.count()).toBe(0));
    expect(await screen.findByText(/Observed data deleted \(1 totals removed\)/)).toBeVisible();
    expect(await database.intervals.count()).toBe(1);
  });

  it('cancelling the delete-all confirmation deletes nothing', async () => {
    const user = userEvent.setup();
    const { database } = await renderWithObservedData();

    await user.click(await screen.findByRole('button', { name: 'Delete all observed data' }));
    const panel = await screen.findByRole('dialog', { name: /Delete all observed data\?/ });
    await user.click(within(panel).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await database.observedBuckets.count()).toBe(1);
  });
});

describe('Settings turning the monitoring mode off', () => {
  it('asks, with "keep" selected by default, and keeps the data on confirm', async () => {
    const user = userEvent.setup();
    const { database, toggle } = await renderWithObservedData();
    await vi.waitFor(() => expect(toggle).toBeChecked());

    await user.click(toggle);
    const panel = await screen.findByRole('dialog', { name: /Turn off monitoring/ });
    expect(within(panel).getByRole('radio', { name: /Keep it until the retention/ })).toBeChecked();
    expect(within(panel).getByRole('radio', { name: 'Delete it now' })).not.toBeChecked();
    expect((await loadSettings()).monitoringMode).toBe('all');
    await user.click(within(panel).getByRole('button', { name: 'Yes, turn off' }));

    await vi.waitFor(async () => expect((await loadSettings()).monitoringMode).toBe('allowlist'));
    expect(await database.observedBuckets.count()).toBe(1);
    expect(await database.intervals.count()).toBe(1);
  });

  it('deletes the observed data now when that answer is chosen', async () => {
    const user = userEvent.setup();
    const { database, toggle } = await renderWithObservedData();
    await vi.waitFor(() => expect(toggle).toBeChecked());

    await user.click(toggle);
    const panel = await screen.findByRole('dialog', { name: /Turn off monitoring/ });
    await user.click(within(panel).getByRole('radio', { name: 'Delete it now' }));
    await user.click(within(panel).getByRole('button', { name: 'Yes, turn off' }));

    await vi.waitFor(async () => expect((await loadSettings()).monitoringMode).toBe('allowlist'));
    await vi.waitFor(async () => expect(await database.observedBuckets.count()).toBe(0));
    expect(await database.intervals.count()).toBe(1);
  });

  it('cancelling keeps the mode on and the data untouched', async () => {
    const user = userEvent.setup();
    const { database, toggle } = await renderWithObservedData();
    await vi.waitFor(() => expect(toggle).toBeChecked());

    await user.click(toggle);
    const panel = await screen.findByRole('dialog', { name: /Turn off monitoring/ });
    await user.click(within(panel).getByRole('radio', { name: 'Delete it now' }));
    await user.click(within(panel).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(toggle).toBeChecked();
    expect((await loadSettings()).monitoringMode).toBe('all');
    expect(await database.observedBuckets.count()).toBe(1);
  });
});
