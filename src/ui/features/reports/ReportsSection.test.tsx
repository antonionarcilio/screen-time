import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, vi } from 'vitest';
import { updateSettings } from '@/storage/settings-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { addInterval } from '@/storage/interval-repository';
import { addCategory, removeCategory, updateCategory } from '@/storage/category-repository';
import { addMonitoringRule, removeMonitoringRule } from '@/storage/monitoring-rule-repository';
import { updateMonitoringRule } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { ReportsSection } from './ReportsSection';

const SAO_PAULO = 'America/Sao_Paulo';
/** Local wall-clock time in Sao Paulo (UTC-3) on 2026-03-15 plus an offset in days. */
const local = (dayOffset: number, hour: number, minute = 0) =>
  Date.UTC(2026, 2, 15 + dayOffset, hour + 3, minute);

const facebookDraft = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

const siteTable = () => screen.findByRole('table', { name: 'Time per site' });
const cellTexts = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const siteCell = async (name: string) => within(await siteTable()).findByRole('cell', { name });

function renderReports() {
  const database = createMemoryScreenTimeDatabase();
  render(<ReportsSection database={database} timeZone={SAO_PAULO} />);
  return database;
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

describe('ReportsSection', () => {
  it('shows the empty state when the range has no data', async () => {
    renderReports();
    expect(await screen.findByText(/No time recorded in this range/)).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Time per site' })).not.toBeInTheDocument();
  });

  it('shows the chart and a table with readable durations per site', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    const database = renderReports();
    await addInterval(database, {
      hostname: 'm.facebook.com',
      startedAt: local(0, 9),
      endedAt: local(0, 10, 30),
    });
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(0, 11),
      endedAt: local(0, 11, 30),
    });

    await user.click(screen.getByRole('button', { name: 'Today' }));

    // The report is live: wait until it has picked up both intervals instead of the first render.
    await waitFor(async () => {
      const rows = within(await siteTable()).getAllByRole('row');
      expect(rows.slice(1).map(cellTexts)).toEqual([
        ['Facebook', '01:30:00', '75%'],
        ['youtube.com', '00:30:00', '25%'],
      ]);
    });
    expect(screen.getByText('02:00:00', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Time per day, by category' })).toBeInTheDocument();
  });

  it('has no by-site/by-category toggle and shows the period total in the daily card', async () => {
    const database = renderReports();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(0, 9),
      endedAt: local(0, 9, 30),
    });
    await screen.findByRole('heading', { name: 'Time per day, by category' });
    expect(screen.queryByRole('button', { name: 'By site' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'By category' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Time per site' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Share by category' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Share by site' })).toBeInTheDocument();
  });

  it('lays out two rows of 8 and 4 columns on a 12-column grid', async () => {
    const database = renderReports();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(0, 9),
      endedAt: local(0, 9, 30),
    });
    const column = async (name: string, span: string) =>
      (await screen.findByRole('heading', { name })).closest(`.lg\\:col-span-${span}`);
    const daily = await column('Time per day, by category', '8');
    expect(daily?.parentElement).toHaveClass('grid-cols-1', 'lg:grid-cols-12');
    expect(await column('Share by category', '4')).not.toBeNull();
    expect(await column('Time per site', '8')).not.toBeNull();
    expect(await column('Share by site', '4')).not.toBeNull();
    const sectionOf = (name: string) =>
      screen.getByRole('heading', { name }).closest('section') as HTMLElement;
    const position = sectionOf('Time per day, by category').compareDocumentPosition(
      sectionOf('Time per site'),
    );
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('changes the range with a quick range button', async () => {
    const user = userEvent.setup();
    const database = renderReports();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(-1, 9),
      endedAt: local(-1, 10),
    });

    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(await screen.findByText(/No time recorded/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Yesterday' }));
    expect(await siteCell('youtube.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yesterday' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('applies a custom range and rejects an inverted one', async () => {
    const user = userEvent.setup();
    const database = renderReports();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(-10, 9),
      endedAt: local(-10, 10),
    });
    await screen.findByText(/No time recorded/);

    await user.click(screen.getByRole('button', { name: 'Custom' }));
    await user.clear(screen.getByLabelText('From'));
    await user.type(screen.getByLabelText('From'), '2026-03-05');
    await user.clear(screen.getByLabelText('To'));
    await user.type(screen.getByLabelText('To'), '2026-03-05');
    expect(await siteCell('youtube.com')).toBeInTheDocument();

    await user.clear(screen.getByLabelText('To'));
    await user.type(screen.getByLabelText('To'), '2026-03-01');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '"2026-03-05" to "2026-03-01" is not a valid range',
    );
  });

  it('updates live when an interval is stored while the page is open', async () => {
    const database = renderReports();
    await screen.findByText(/No time recorded/);

    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(0, 9),
      endedAt: local(0, 9, 20),
    });

    expect(await siteCell('youtube.com')).toBeInTheDocument();
  });

  it('counts the interval in progress when the range includes today', async () => {
    const user = userEvent.setup();
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'youtube.com', startedAt: local(0, 11, 45) },
    });
    renderReports();

    await user.click(screen.getByRole('button', { name: 'Today' }));

    expect(await siteCell('00:15:00')).toBeInTheDocument();
  });

  it('shows renamed sites for past data and raw hostnames after a rule is removed', async () => {
    const user = userEvent.setup();
    const rule = await addMonitoringRule(facebookDraft);
    const database = renderReports();
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: local(0, 9),
      endedAt: local(0, 10),
    });
    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(await siteCell('Facebook')).toBeInTheDocument();

    await updateMonitoringRule(rule.id, { ...facebookDraft, displayName: 'Meta Facebook' });
    expect(await siteCell('Meta Facebook')).toBeInTheDocument();

    await removeMonitoringRule(rule.id);
    expect(await siteCell('facebook.com')).toBeInTheDocument();
  });

  it('splits an interval crossing midnight between two days in the totals', async () => {
    const user = userEvent.setup();
    const database = renderReports();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(-1, 23, 30),
      endedAt: local(0, 0, 30),
    });

    await user.click(screen.getByRole('button', { name: 'Yesterday' }));
    expect(await siteCell('00:30:00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(await siteCell('00:30:00')).toBeInTheDocument();
  });

  it('stacks time per day by category, with uncategorized, and regroups when the category changes', async () => {
    const user = userEvent.setup();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({ ...facebookDraft, categoryId: social.id });
    const database = renderReports();
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: local(0, 9),
      endedAt: local(0, 10),
    });
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(0, 11),
      endedAt: local(0, 11, 20),
    });
    await user.click(screen.getByRole('button', { name: 'Today' }));

    const table = await screen.findByRole('table', { name: 'Time per day, by category' });
    const headers = () =>
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent);
    // The table can appear before the live query has delivered both intervals, so it is awaited.
    await waitFor(() => {
      expect(headers()).toEqual(['Day', 'Social', 'Uncategorized', 'Time']);
      expect(within(table).getAllByRole('row').slice(1).map(cellTexts)).toEqual([
        ['2026-03-15', '01:00:00', '00:20:00', '01:20:00'],
      ]);
    });
    expect(screen.getByRole('button', { name: /^Social\s*75%/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Uncategorized\s*25%/ })).toBeInTheDocument();

    await updateCategory(social.id, { name: 'Networks', color: '#4f46e5' });
    await waitFor(() => expect(headers()).toContain('Networks'));

    await removeCategory(social.id);
    // Both sites are uncategorized now, so the two buckets collapse into one series.
    await waitFor(() => expect(headers()).toEqual(['Day', 'Uncategorized', 'Time']));
    expect(within(table).getAllByRole('cell', { name: '01:20:00' })).toHaveLength(2);
  });

  it('includes empty days in the daily table', async () => {
    const database = renderReports();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(0, 9),
      endedAt: local(0, 10),
    });
    const table = await screen.findByRole('table', { name: 'Time per day, by category' });
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(8));
    expect(within(table).getAllByRole('cell', { name: '2026-03-12' })).toHaveLength(1);
  });
});

// Seam 2: the "time outside your list" line over seeded observed buckets and the stored mode.
describe('ReportsSection time outside your list', () => {
  const observe = (database: ReturnType<typeof renderReports>, minutes: number, day = 0) =>
    addObservedSpan(
      database,
      { hostname: 'reddit.com', startedAt: local(day, 9), endedAt: local(day, 9, minutes) },
      SAO_PAULO,
    );
  const outsideLine = () => screen.findByText('Time outside your list:');

  it('shows the total beside the report with no note when the mode is on', async () => {
    await updateSettings({ monitoringMode: 'all' });
    const database = renderReports();
    await observe(database, 45);
    const label = await outsideLine();
    expect(label.parentElement).toHaveTextContent('Time outside your list: 00:45:00');
    expect(screen.queryByText(/is off/)).not.toBeInTheDocument();
  });

  it('shows kept data with a note when the mode is off', async () => {
    await updateSettings({ monitoringMode: 'allowlist' });
    const database = renderReports();
    await observe(database, 20);
    expect((await outsideLine()).parentElement).toHaveTextContent('00:20:00');
    expect(await screen.findByText(/Monitoring of every site is off/)).toBeInTheDocument();
  });

  it('is hidden when nothing was observed, in either mode', async () => {
    await updateSettings({ monitoringMode: 'all' });
    renderReports();
    await screen.findByText(/No time recorded in this range/);
    expect(screen.queryByText(/Time outside your list/)).not.toBeInTheDocument();
  });

  it('follows the selected range and updates live', async () => {
    const user = userEvent.setup();
    await updateSettings({ monitoringMode: 'all' });
    const database = renderReports();
    await observe(database, 10, -3);
    expect((await outsideLine()).parentElement).toHaveTextContent('00:10:00');
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await waitFor(() =>
      expect(screen.queryByText(/Time outside your list/)).not.toBeInTheDocument(),
    );
    await observe(database, 30);
    expect((await outsideLine()).parentElement).toHaveTextContent('00:30:00');
  });

  it('leaves every monitored number unchanged', async () => {
    const user = userEvent.setup();
    const database = renderReports();
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: local(0, 11),
      endedAt: local(0, 11, 30),
    });
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await waitFor(async () =>
      expect(cellTexts((await siteTable()).querySelectorAll('tr')[1]!)).toEqual([
        'youtube.com',
        '00:30:00',
        '100%',
      ]),
    );
    await observe(database, 50);
    await outsideLine();
    expect(cellTexts((await siteTable()).querySelectorAll('tr')[1]!)).toEqual([
      'youtube.com',
      '00:30:00',
      '100%',
    ]);
    expect(screen.getByText('00:30:00', { selector: 'strong' })).toBeInTheDocument();
  });
});
