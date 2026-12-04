import { render, screen, within } from '@testing-library/react';
import { addExcludedHostname } from '@/storage/exclusion-list-repository';
import { addInterval } from '@/storage/interval-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { DiscoverSection } from './DiscoverSection';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
// A Thursday: this week is Sunday 2026-01-11 to today, the same days of the week before are 01-04 to 01-08.
const NOW = Date.UTC(2026, 0, 15, 12);
const readNow = () => NOW;

type TestDatabase = ReturnType<typeof createMemoryScreenTimeDatabase>;

async function observe(database: TestDatabase, hostname: string, daysAgo: number, minutes: number) {
  const startedAt = NOW - daysAgo * DAY;
  await addObservedSpan(
    database,
    { hostname, startedAt, endedAt: startedAt + minutes * MINUTE },
    'UTC',
  );
}

function renderSection(database: TestDatabase) {
  installEnglishTranslations();
  render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);
}

async function rowOf(hostname: string): Promise<HTMLElement> {
  const cell = await screen.findByText(hostname);
  return cell.closest('tr') as HTMLElement;
}

// Seam 2: the Variacao column, the three figures and the excluded state over seeded data.
describe('Discover variation column', () => {
  it('shows "new" for a site with no time the week before and a percent for the others', async () => {
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'fresh.com', 0, 30);
    await observe(database, 'growing.com', 0, 30);
    await observe(database, 'growing.com', 7, 20);
    await observe(database, 'shrinking.com', 1, 15);
    await observe(database, 'shrinking.com', 8, 20);
    renderSection(database);

    expect(within(await rowOf('fresh.com')).getByText('new')).toBeInTheDocument();
    expect(within(await rowOf('growing.com')).getByText('↑ 50%')).toBeInTheDocument();
    expect(within(await rowOf('shrinking.com')).getByText('↓ 25%')).toBeInTheDocument();
  });

  it('draws one bar per week, the current one in the chart green', async () => {
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'a.com', 0, 30);
    await observe(database, 'a.com', 7, 60);
    renderSection(database);

    const bars = (await rowOf('a.com')).querySelectorAll('[aria-hidden="true"] > span');
    expect([...bars].map((bar) => bar.className.includes('bg-chart-1'))).toEqual([
      false,
      false,
      false,
      true,
    ]);
    expect([...bars].map((bar) => (bar as HTMLElement).style.height)).toEqual([
      '2px',
      '2px',
      '20px',
      '10px',
    ]);
  });
});

describe('Discover summary figures', () => {
  it('shows the time outside the list, its share of all time and the change against last week', async () => {
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'a.com', 0, 10);
    await observe(database, 'a.com', 7, 5);
    await addInterval(database, {
      hostname: 'watched.com',
      startedAt: NOW - DAY,
      endedAt: NOW - DAY + 90 * MINUTE,
    });
    renderSection(database);

    const outside = await screen.findByRole('group', { name: 'outside your list this week' });
    expect(outside).toHaveTextContent('10min');
    expect(screen.getByRole('group', { name: /of total time/ })).toHaveTextContent('10%');
    const change = screen.getByRole('group', { name: 'vs previous week (5min)' });
    expect(change).toHaveTextContent('↑ 100%');
  });
});

describe('Discover excluded state', () => {
  it('shows an excluded site as already excluded, without actions', async () => {
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'old.reddit.com', 0, 10);
    await observe(database, 'free.com', 0, 5);
    await addExcludedHostname('reddit.com');
    renderSection(database);

    const excluded = await rowOf('old.reddit.com');
    expect(await within(excluded).findByText('Already excluded')).toBeInTheDocument();
    expect(within(excluded).queryByRole('button')).not.toBeInTheDocument();
    expect(excluded).toHaveClass('opacity-55');
    expect(within(await rowOf('free.com')).getAllByRole('button')).toHaveLength(2);
  });
});
