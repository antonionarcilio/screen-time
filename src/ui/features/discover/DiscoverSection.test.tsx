import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { updateSettings } from '@/storage/settings-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { DiscoverSection } from './DiscoverSection';

const MINUTE = 60_000;
const NINE = Date.UTC(2026, 0, 15, 9);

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
    render(<DiscoverSection database={database} />);

    const rows = await screen.findAllByRole('row');
    const cells = rows.slice(1).map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );
    expect(cells).toEqual([
      ['big.com', '2h 5min', 'Monitor'],
      ['middle.com', '45min', 'Monitor'],
      ['small.com', '5min', 'Monitor'],
    ]);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('explains the empty state when the mode is on and nothing was observed', async () => {
    installEnglishTranslations();
    await updateSettings({ monitoringMode: 'all' });
    render(<DiscoverSection database={createMemoryScreenTimeDatabase()} />);

    expect(await screen.findByText(/No site has been observed yet/)).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('explains how to turn the mode on when it is off', async () => {
    installEnglishTranslations();
    render(<DiscoverSection database={createMemoryScreenTimeDatabase()} />);

    const notice = await screen.findByRole('status');
    expect(notice).toHaveTextContent('Monitoring of every site is off');
    expect(notice).toHaveTextContent('Settings tab');
    expect(screen.queryByText(/No site has been observed yet/)).not.toBeInTheDocument();
  });

  it('still lists what was kept when the mode is off', async () => {
    installEnglishTranslations();
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'kept.com', 10);
    render(<DiscoverSection database={database} />);

    expect(await screen.findByText('kept.com')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('updates live when time is observed while the tab is open', async () => {
    installEnglishTranslations();
    await updateSettings({ monitoringMode: 'all' });
    const database = createMemoryScreenTimeDatabase();
    render(<DiscoverSection database={database} />);
    await screen.findByText(/No site has been observed yet/);

    await observe(database, 'new.com', 30);

    expect(await screen.findByText('new.com')).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.getByText('30min')).toBeInTheDocument());
    expect(screen.queryByText(/No site has been observed yet/)).not.toBeInTheDocument();
  });
});
