import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { updateSettings } from '@/storage/settings-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { DiscoverSection } from './DiscoverSection';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const NOW = Date.UTC(2026, 0, 15, 12);

async function seedObserved(entries: [string, number, number][], timeZone = 'UTC') {
  const database = createMemoryScreenTimeDatabase();
  for (const [hostname, daysAgo, minutes] of entries) {
    const startedAt = NOW - daysAgo * DAY;
    await addObservedSpan(
      database,
      { hostname, startedAt, endedAt: startedAt + minutes * MINUTE },
      timeZone,
    );
  }
  return database;
}

function renderSection(
  database: ReturnType<typeof createMemoryScreenTimeDatabase>,
  timeZone = 'UTC',
) {
  installEnglishTranslations();
  render(<DiscoverSection database={database} readNow={() => NOW} timeZone={timeZone} />);
}

function listedSites(): string[] {
  return screen
    .queryAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent ?? '');
}

// Seam 2: the period selector and the Monitor action over seeded buckets and rules.
describe('Discover period selector', () => {
  it('defaults to this week and widens or narrows the list and ordering by period', async () => {
    const user = userEvent.setup();
    const database = await seedObserved([
      ['old.com', 60, 90],
      ['month.com', 20, 50],
      ['week.com', 2, 10],
      ['today.com', 0, 20],
    ]);
    renderSection(database);

    const select = await screen.findByLabelText('Period');
    expect(select).toHaveValue('thisWeek');
    await waitFor(() => expect(listedSites()).toEqual(['today.com', 'week.com']));

    await user.selectOptions(select, 'Everything retained');
    await waitFor(() =>
      expect(listedSites()).toEqual(['old.com', 'month.com', 'today.com', 'week.com']),
    );

    await user.selectOptions(select, 'Last 30 days');
    await waitFor(() => expect(listedSites()).toEqual(['month.com', 'today.com', 'week.com']));

    await user.selectOptions(select, 'Last 7 days');
    await waitFor(() => expect(listedSites()).toEqual(['today.com', 'week.com']));
  });

  it('explains an empty period when sites exist only outside it', async () => {
    const user = userEvent.setup();
    await updateSettings({ monitoringMode: 'all' });
    renderSection(await seedObserved([['old.com', 60, 10]]));

    await user.selectOptions(await screen.findByLabelText('Period'), 'Last 7 days');

    expect(await screen.findByText(/No site was observed in this period/)).toBeInTheDocument();
  });
});

describe('Discover Monitor action', () => {
  it('creates an enabled rule with the suggested name and shows the site as monitored', async () => {
    const user = userEvent.setup();
    const database = await seedObserved([['youtube.com', 0, 30]]);
    renderSection(database);

    await user.click(await screen.findByRole('button', { name: 'Monitor youtube.com' }));

    expect(await screen.findByText('Already monitored')).toBeInTheDocument();
    expect(await listMonitoringRules()).toMatchObject([
      { hostnamePattern: 'youtube.com', displayName: 'YouTube', enabled: true },
    ]);
    expect(await database.observedBuckets.toArray()).toEqual([
      { day: '2026-01-15', hour: 12, hostname: 'youtube.com', milliseconds: 30 * MINUTE },
    ]);
    expect(screen.queryByRole('button', { name: /Monitor youtube.com/ })).not.toBeInTheDocument();
  });

  it('shows already monitored, without the action, for enabled and paused rules', async () => {
    await addMonitoringRule({
      hostnamePattern: 'reddit.com',
      displayName: 'Reddit',
      enabled: true,
    });
    await addMonitoringRule({ hostnamePattern: 'news.com', displayName: 'News', enabled: false });
    renderSection(
      await seedObserved([
        ['m.reddit.com', 0, 5],
        ['news.com', 0, 4],
        ['free.com', 0, 3],
      ]),
    );

    expect(await screen.findByRole('button', { name: 'Monitor free.com' })).toBeInTheDocument();
    expect(screen.getByText('Already monitored')).toBeInTheDocument();
    expect(screen.getByText('Already monitored (paused)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Monitor m.reddit.com' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Monitor news.com' })).not.toBeInTheDocument();
  });

  it('is operable from the keyboard', async () => {
    const user = userEvent.setup();
    renderSection(await seedObserved([['twitch.tv', 0, 5]]));
    const button = await screen.findByRole('button', { name: 'Monitor twitch.tv' });

    await user.tab();
    await user.tab();
    button.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Already monitored')).toBeInTheDocument();
  });
});
