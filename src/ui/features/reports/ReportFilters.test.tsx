import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, vi } from 'vitest';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { ReportsSection } from './ReportsSection';

const SAO_PAULO = 'America/Sao_Paulo';
/** Local wall-clock time in Sao Paulo (UTC-3) on Sunday 2026-03-15 plus an offset in days. */
const local = (dayOffset: number, hour: number, minute = 0) =>
  Date.UTC(2026, 2, 15 + dayOffset, hour + 3, minute);

const siteTable = () => screen.findByRole('table', { name: 'Time per site' });

async function siteRows() {
  const rows = within(await siteTable())
    .getAllByRole('row')
    .slice(1);
  return rows.map((row) =>
    within(row)
      .getAllByRole('cell')
      .map((cell) => cell.textContent),
  );
}

/**
 * Sunday 15: Facebook (Social) 1h. Saturday 14: youtube.com 20min. Friday 13: example.com 45min.
 * The default range (last 7 days) holds all of it.
 */
async function renderWithHistory() {
  const social = await addCategory({ name: 'Social', color: '#4f46e5' });
  await addMonitoringRule({
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    enabled: true,
    categoryId: social.id,
  });
  const database = createMemoryScreenTimeDatabase();
  render(<ReportsSection database={database} timeZone={SAO_PAULO} />);
  const intervals = [
    { hostname: 'm.facebook.com', startedAt: local(0, 9), endedAt: local(0, 10) },
    { hostname: 'youtube.com', startedAt: local(-1, 20), endedAt: local(-1, 20, 20) },
    { hostname: 'example.com', startedAt: local(-2, 10), endedAt: local(-2, 10, 45) },
  ];
  for (const interval of intervals) await addInterval(database, interval);
  // The report is live: wait until it has picked up all three intervals.
  await waitFor(async () => expect(await siteRows()).toHaveLength(3));
  return userEvent.setup();
}

beforeEach(() => {
  installEnglishTranslations();
  stubResizeObserver();
  // Only Date is faked: timers and promises must keep running for Dexie and testing-library.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(local(0, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('report charts', () => {
  it('shows the daily and share charts with their accessible names', async () => {
    await renderWithHistory();

    for (const name of ['Time per day', 'Share by site', 'Share by category']) {
      expect(screen.getByRole('img', { name })).toBeInTheDocument();
    }
  });

  it('lists each site and category share next to its chart', async () => {
    await renderWithHistory();

    const sites = screen.getByRole('img', { name: 'Share by site' }).parentElement!;
    expect(
      within(sites)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Facebook01:00:00 (48%)', 'example.com00:45:00 (36%)', 'youtube.com00:20:00 (16%)']);
    const categories = screen.getByRole('img', { name: 'Share by category' }).parentElement!;
    expect(
      within(categories)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Uncategorized01:05:00 (52%)', 'Social01:00:00 (48%)']);
  });
});

describe('report filters', () => {
  it('filters every view by site and offers every site as an option', async () => {
    const user = await renderWithHistory();

    await user.selectOptions(screen.getByLabelText('Site'), 'youtube.com');

    await waitFor(async () =>
      expect(await siteRows()).toEqual([['youtube.com', '00:20:00', '100%']]),
    );
    expect(screen.getByText('00:20:00', { selector: 'strong' })).toBeInTheDocument();
    const share = screen.getByRole('img', { name: 'Share by site' }).parentElement!;
    expect(within(share).getAllByRole('listitem')).toHaveLength(1);
    const options = within(screen.getByLabelText('Site')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'All',
      'example.com',
      'Facebook',
      'youtube.com',
    ]);
  });

  it('filters by category, including uncategorized', async () => {
    const user = await renderWithHistory();

    await user.selectOptions(screen.getByLabelText('Category'), 'Social');
    await waitFor(async () => expect(await siteRows()).toEqual([['Facebook', '01:00:00', '100%']]));

    await user.selectOptions(screen.getByLabelText('Category'), 'Uncategorized');
    await waitFor(async () =>
      expect(await siteRows()).toEqual([
        ['example.com', '00:45:00', '69%'],
        ['youtube.com', '00:20:00', '31%'],
      ]),
    );
  });

  it('filters by day of the week, with several days combinable', async () => {
    const user = await renderWithHistory();
    const saturday = screen.getByRole('button', { name: 'Sat' });

    await user.click(saturday);
    expect(saturday).toHaveAttribute('aria-pressed', 'true');
    await waitFor(async () =>
      expect(await siteRows()).toEqual([['youtube.com', '00:20:00', '100%']]),
    );

    await user.click(screen.getByRole('button', { name: 'Sun' }));
    await waitFor(async () =>
      expect(await siteRows()).toEqual([
        ['Facebook', '01:00:00', '75%'],
        ['youtube.com', '00:20:00', '25%'],
      ]),
    );

    await user.click(saturday);
    expect(saturday).toHaveAttribute('aria-pressed', 'false');
  });

  it('combines the filters with the date range', async () => {
    const user = await renderWithHistory();

    await user.selectOptions(screen.getByLabelText('Category'), 'Uncategorized');
    await user.click(screen.getByRole('button', { name: 'Fri' }));
    await waitFor(async () =>
      expect(await siteRows()).toEqual([['example.com', '00:45:00', '100%']]),
    );

    await user.click(screen.getByRole('button', { name: 'Yesterday' }));
    expect(await screen.findByText(/No time matches these filters/)).toBeInTheDocument();
  });

  it('says so when filters match nothing, and clears them with one button', async () => {
    const user = await renderWithHistory();

    await user.selectOptions(screen.getByLabelText('Site'), 'Facebook');
    await user.click(screen.getByRole('button', { name: 'Sat' }));
    expect(await screen.findByText(/No time matches these filters/)).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Time per site' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(async () => expect(await siteRows()).toHaveLength(3));
    expect(screen.getByLabelText('Site')).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });
});

describe('site table', () => {
  it('sorts by a column and flips the direction on a second click', async () => {
    const user = await renderWithHistory();
    const table = await siteTable();
    const names = async () => (await siteRows()).map(([name]) => name);
    const sortedBy = (name: RegExp) => within(table).getByRole('columnheader', { name });
    expect(await names()).toEqual(['Facebook', 'example.com', 'youtube.com']);
    expect(sortedBy(/^Time/)).toHaveAttribute('aria-sort', 'descending');

    await user.click(within(table).getByRole('button', { name: /^Time/ }));
    expect(await names()).toEqual(['youtube.com', 'example.com', 'Facebook']);
    expect(sortedBy(/^Time/)).toHaveAttribute('aria-sort', 'ascending');

    await user.click(within(table).getByRole('button', { name: /^Site/ }));
    expect(await names()).toEqual(['example.com', 'Facebook', 'youtube.com']);
    expect(sortedBy(/^Site/)).toHaveAttribute('aria-sort', 'ascending');
    expect(sortedBy(/^Time/)).toHaveAttribute('aria-sort', 'none');

    await user.click(within(table).getByRole('button', { name: /^Site/ }));
    expect(await names()).toEqual(['youtube.com', 'Facebook', 'example.com']);
  });

  it('filters rows by what is typed in the search box', async () => {
    const user = await renderWithHistory();

    await user.type(screen.getByRole('searchbox', { name: 'Search sites' }), 'EXAMPLE');
    await waitFor(async () =>
      expect(await siteRows()).toEqual([['example.com', '00:45:00', '36%']]),
    );

    await user.clear(screen.getByRole('searchbox', { name: 'Search sites' }));
    await waitFor(async () => expect(await siteRows()).toHaveLength(3));
  });
});
