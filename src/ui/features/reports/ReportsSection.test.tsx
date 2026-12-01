import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, vi } from 'vitest';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { addInterval } from '@/storage/interval-repository';
import { addMonitoringRule, removeMonitoringRule } from '@/storage/monitoring-rule-repository';
import { updateMonitoringRule } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { enableLiveQueries } from '@/testing/enable-live-queries';
import { ReportsSection } from './ReportsSection';

const SAO_PAULO = 'America/Sao_Paulo';
/** Local wall-clock time in Sao Paulo (UTC-3) on 2026-03-15 plus an offset in days. */
const local = (dayOffset: number, hour: number, minute = 0) =>
  Date.UTC(2026, 2, 15 + dayOffset, hour + 3, minute);

const facebookDraft = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

function renderReports() {
  const database = createMemoryScreenTimeDatabase();
  render(<ReportsSection database={database} timeZone={SAO_PAULO} />);
  return database;
}

beforeEach(() => {
  installEnglishTranslations();
  stubResizeObserver();
  enableLiveQueries();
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
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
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

    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row');
    expect(
      within(rows[1]!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Facebook', '1h 30m', '75%']);
    expect(
      within(rows[2]!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['youtube.com', '30m', '25%']);
    expect(screen.getByText('2h')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Time per day' })).toBeInTheDocument();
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
    expect(await screen.findByRole('cell', { name: 'youtube.com' })).toBeInTheDocument();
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
    expect(await screen.findByRole('cell', { name: 'youtube.com' })).toBeInTheDocument();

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

    expect(await screen.findByRole('cell', { name: 'youtube.com' })).toBeInTheDocument();
  });

  it('counts the interval in progress when the range includes today', async () => {
    const user = userEvent.setup();
    await saveTrackingState({
      focusedTab: null,
      openInterval: { hostname: 'youtube.com', startedAt: local(0, 11, 45) },
    });
    renderReports();

    await user.click(screen.getByRole('button', { name: 'Today' }));

    expect(await screen.findByRole('cell', { name: '15m' })).toBeInTheDocument();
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
    expect(await screen.findByRole('cell', { name: 'Facebook' })).toBeInTheDocument();

    await updateMonitoringRule(rule.id, { ...facebookDraft, displayName: 'Meta Facebook' });
    expect(await screen.findByRole('cell', { name: 'Meta Facebook' })).toBeInTheDocument();

    await removeMonitoringRule(rule.id);
    expect(await screen.findByRole('cell', { name: 'facebook.com' })).toBeInTheDocument();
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
    expect(await screen.findByRole('cell', { name: '30m' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(await screen.findByRole('cell', { name: '30m' })).toBeInTheDocument();
  });
});
