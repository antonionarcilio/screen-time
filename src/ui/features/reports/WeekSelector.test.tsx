import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, vi } from 'vitest';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { ReportsSection } from './ReportsSection';

const SAO_PAULO = 'America/Sao_Paulo';
/** Local wall-clock time in Sao Paulo (UTC-3) on Wednesday 2026-03-18 plus an offset in days. */
const local = (dayOffset: number, hour: number, minute = 0) =>
  Date.UTC(2026, 2, 18 + dayOffset, hour + 3, minute);

const selector = () => screen.getByRole('group', { name: 'Week shown in the heatmap' });
const button = (name: string) => within(selector()).getByRole('button', { name });
const rangeLabel = () => within(selector()).getByRole('status');
const dateInput = () => within(selector()).getByLabelText('Go to the week of');
// A native date input fires one change with the complete value; typing char by char is not that.
const pickDate = (value: string) => fireEvent.change(dateInput(), { target: { value } });
const cellNamed = (name: string) => screen.findByRole('gridcell', { name });

async function renderReports(
  intervals: { hostname: string; startedAt: number; endedAt: number }[],
) {
  const database = createMemoryScreenTimeDatabase();
  for (const interval of intervals) await addInterval(database, interval);
  render(<ReportsSection database={database} timeZone={SAO_PAULO} />);
  await screen.findByRole('grid', { name: /Time per hour for each day/ });
  return database;
}

// One interval 15 days back (week of 03-01) and one this week.
const twoWeeks = [
  { hostname: 'x.com', startedAt: local(-15, 10), endedAt: local(-15, 10, 40) },
  { hostname: 'youtube.com', startedAt: local(0, 8), endedAt: local(0, 8, 30) },
];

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

describe('week selector', () => {
  it('opens on the current week and announces its date range', async () => {
    await renderReports(twoWeeks);

    expect(rangeLabel()).toHaveTextContent('2026-03-15 to 2026-03-21');
    expect(await cellNamed('Wed 03-18, 08:00: 00:30:00')).toBeInTheDocument();
    expect(button('Next week')).toBeDisabled();
    expect(button('Previous week')).toBeEnabled();
  });

  it('moves back and forth with previous, next and this week', async () => {
    const user = userEvent.setup();
    await renderReports(twoWeeks);

    await user.click(button('Previous week'));
    expect(rangeLabel()).toHaveTextContent('2026-03-08 to 2026-03-14');
    expect(button('Next week')).toBeEnabled();
    await user.click(button('Previous week'));
    expect(rangeLabel()).toHaveTextContent('2026-03-01 to 2026-03-07');
    expect(await cellNamed('Tue 03-03, 10:00: 00:40:00')).toBeInTheDocument();

    await user.click(button('Next week'));
    expect(rangeLabel()).toHaveTextContent('2026-03-08 to 2026-03-14');
    await user.click(button('Previous week'));
    await user.click(button('This week'));
    expect(rangeLabel()).toHaveTextContent('2026-03-15 to 2026-03-21');
    expect(await cellNamed('Wed 03-18, 08:00: 00:30:00')).toBeInTheDocument();
  });

  it('disables previous on the week of the oldest interval', async () => {
    const user = userEvent.setup();
    await renderReports(twoWeeks);

    await user.click(button('Previous week'));
    await user.click(button('Previous week'));

    expect(rangeLabel()).toHaveTextContent('2026-03-01 to 2026-03-07');
    expect(button('Previous week')).toBeDisabled();
  });

  it('disables previous when nothing is recorded at all', async () => {
    await renderReports([]);

    expect(button('Previous week')).toBeDisabled();
    expect(button('Next week')).toBeDisabled();
  });

  it('counts the interval in progress when it began before the stored history', async () => {
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'x.com', startedAt: local(-8, 9) },
    });
    await renderReports([]);

    await waitFor(() => expect(button('Previous week')).toBeEnabled());
  });

  it('selects the week of a picked date and bounds the date input', async () => {
    await renderReports(twoWeeks);

    expect(dateInput()).toHaveAttribute('max', '2026-03-18');
    expect(dateInput()).toHaveAttribute('min', '2026-03-01');
    pickDate('2026-03-04');

    await waitFor(() => expect(rangeLabel()).toHaveTextContent('2026-03-01 to 2026-03-07'));
    expect(dateInput()).toHaveValue('2026-03-01');
    expect(await cellNamed('Tue 03-03, 10:00: 00:40:00')).toBeInTheDocument();
  });

  it('clamps a picked date that is outside the selectable weeks', async () => {
    await renderReports(twoWeeks);

    pickDate('2026-04-20');
    await waitFor(() => expect(rangeLabel()).toHaveTextContent('2026-03-15 to 2026-03-21'));

    pickDate('2026-01-05');
    await waitFor(() => expect(rangeLabel()).toHaveTextContent('2026-03-01 to 2026-03-07'));
  });

  it('keeps the site and category filters when the week changes', async () => {
    const user = userEvent.setup();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({
      hostnamePattern: 'youtube.com',
      displayName: 'YouTube',
      enabled: true,
      categoryId: social.id,
    });
    await renderReports([
      ...twoWeeks,
      { hostname: 'youtube.com', startedAt: local(-8, 20), endedAt: local(-8, 21) },
    ]);

    await user.selectOptions(screen.getByLabelText('Category'), 'Social');
    await user.click(button('Previous week'));

    expect(await cellNamed('Tue 03-10, 20:00: 01:00:00')).toBeInTheDocument();
    await user.click(button('Previous week'));
    // The week of 03-01 has x.com time only, which the Social filter hides.
    expect(await screen.findByText('Nothing was recorded this week.')).toBeInTheDocument();
    expect(screen.queryByRole('gridcell', { name: 'Tue 03-03, 10:00: 00:40:00' })).toBeNull();
  });

  it('draws the days that have not happened yet as empty cells', async () => {
    await renderReports(twoWeeks);

    const friday = await cellNamed('Fri 03-20, 08:00: no time');
    expect(friday).toHaveAttribute('data-level', '0');
  });

  it('works with the keyboard only, in a natural focus order', async () => {
    const user = userEvent.setup();
    await renderReports(twoWeeks);
    const order = [button('Previous week'), button('Next week'), button('This week'), dateInput()];

    await user.click(document.body);
    await user.tab();
    // Earlier controls (range, filters) come first; walk until the selector is reached.
    while (document.activeElement !== order[0]) await user.tab();
    await user.keyboard('{Enter}');
    expect(rangeLabel()).toHaveTextContent('2026-03-08 to 2026-03-14');

    await user.tab();
    expect(document.activeElement).toBe(order[1]);
    await user.tab();
    expect(document.activeElement).toBe(order[2]);
    await user.tab();
    expect(document.activeElement).toBe(order[3]);

    await user.tab({ shift: true });
    await user.keyboard(' ');
    expect(rangeLabel()).toHaveTextContent('2026-03-15 to 2026-03-21');
  });
});
