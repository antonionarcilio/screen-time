import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { listExcludedHostnames } from '@/storage/exclusion-list-repository';
import { updateSettings } from '@/storage/settings-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { DiscoverSection } from './DiscoverSection';

const MINUTE = 60_000;
const NINE = Date.UTC(2026, 0, 15, 9);
// The tab opens on "this week": the clock is set to the day the seeded time was observed.
const readNow = () => NINE + 3_600_000;

function observe(
  database: ReturnType<typeof createMemoryScreenTimeDatabase>,
  hostname: string,
  minutes: number,
) {
  return addObservedSpan(
    database,
    { hostname, startedAt: NINE, endedAt: NINE + minutes * MINUTE },
    'UTC',
  );
}

// Seam 2: the Discover tab over seeded observed buckets and the stored mode.
describe('Discover section', () => {
  it('lists observed sites with their total time, largest first', async () => {
    installEnglishTranslations();
    await updateSettings({ monitoringMode: 'all' });
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'small.com', 5);
    await observe(database, 'big.com', 125);
    await observe(database, 'middle.com', 45);
    render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);

    const rows = await screen.findAllByRole('row');
    const cells = rows.slice(1).map((row) =>
      within(row)
        .getAllByRole('cell')
        .slice(0, 2)
        .map((cell) => cell.textContent),
    );
    expect(cells).toEqual([
      ['big.com', '2h 5min'],
      ['middle.com', '45min'],
      ['small.com', '5min'],
    ]);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('explains the empty state when the mode is on and nothing was observed', async () => {
    installEnglishTranslations();
    await updateSettings({ monitoringMode: 'all' });
    render(
      <DiscoverSection
        database={createMemoryScreenTimeDatabase()}
        readNow={readNow}
        timeZone="UTC"
      />,
    );

    expect(await screen.findByText(/No site was observed in this period/)).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('explains how to turn the mode on when it is off', async () => {
    installEnglishTranslations();
    render(
      <DiscoverSection
        database={createMemoryScreenTimeDatabase()}
        readNow={readNow}
        timeZone="UTC"
      />,
    );

    const notice = await screen.findByRole('status');
    expect(notice).toHaveTextContent('Monitoring of every site is off');
    expect(notice).toHaveTextContent('Settings tab');
    expect(screen.queryByText(/No site was observed in this period/)).not.toBeInTheDocument();
  });

  it('still lists what was kept when the mode is off', async () => {
    installEnglishTranslations();
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'kept.com', 10);
    render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);

    expect(await screen.findByText('kept.com')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('updates live when time is observed while the tab is open', async () => {
    installEnglishTranslations();
    await updateSettings({ monitoringMode: 'all' });
    const database = createMemoryScreenTimeDatabase();
    render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);
    await screen.findByText(/No site was observed in this period/);

    await observe(database, 'new.com', 30);

    expect(await screen.findByText('new.com')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(within(screen.getByRole('table')).getByText('30min')).toBeInTheDocument(),
    );
    expect(screen.queryByText(/No site was observed in this period/)).not.toBeInTheDocument();
  });

  it('asks for confirmation before excluding and deleting, and does nothing on cancel', async () => {
    installEnglishTranslations();
    const user = userEvent.setup();
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'reddit.com', 10);
    render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);

    await user.click(await screen.findByRole('button', { name: 'Exclude reddit.com' }));
    const panel = screen.getByRole('dialog');
    expect(panel).toHaveTextContent('everything already recorded for it and its subdomains');
    await user.click(within(panel).getByRole('button', { name: 'Cancel' }));

    expect(await listExcludedHostnames()).toEqual([]);
    expect(await database.observedBuckets.count()).toBe(1);
    expect(screen.getByText('reddit.com')).toBeInTheDocument();
  });

  it('excludes the site and deletes its data, including subdomain rows, once confirmed', async () => {
    installEnglishTranslations();
    const user = userEvent.setup();
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'reddit.com', 10);
    await observe(database, 'old.reddit.com', 5);
    await observe(database, 'keep.com', 7);
    render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);

    await user.click(await screen.findByRole('button', { name: 'Exclude reddit.com' }));
    await user.click(screen.getByRole('button', { name: 'Yes, exclude and delete' }));

    await vi.waitFor(() => expect(screen.queryByText('old.reddit.com')).not.toBeInTheDocument());
    expect(screen.queryByText('reddit.com')).not.toBeInTheDocument();
    expect(screen.getByText('keep.com')).toBeInTheDocument();
    expect(await listExcludedHostnames()).toEqual(['reddit.com']);
  });

  it('explains a refusal and deletes nothing when a monitored site conflicts', async () => {
    installEnglishTranslations();
    const user = userEvent.setup();
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'reddit.com', 10);
    await addMonitoringRule({ hostnamePattern: 'a.reddit.com', displayName: 'A', enabled: false });
    render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);

    await user.click(await screen.findByRole('button', { name: 'Exclude reddit.com' }));
    await user.click(screen.getByRole('button', { name: 'Yes, exclude and delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('a.reddit.com');
    expect(await database.observedBuckets.count()).toBe(1);
    expect(await listExcludedHostnames()).toEqual([]);
  });
});
