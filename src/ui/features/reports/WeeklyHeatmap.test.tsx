import { act, render, screen, waitFor, within } from '@testing-library/react';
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

const heatmapGrid = () => screen.findByRole('grid', { name: /Time per hour for each day/ });
const cellNamed = async (name: string) =>
  within(await heatmapGrid()).findByRole('gridcell', { name });
const readout = () => screen.getByTestId('heatmap-readout');

function renderReports() {
  const database = createMemoryScreenTimeDatabase();
  render(<ReportsSection database={database} timeZone={SAO_PAULO} />);
  return database;
}

async function seedBusyTuesday(database: ReturnType<typeof renderReports>) {
  await addInterval(database, {
    hostname: 'youtube.com',
    startedAt: local(-1, 21),
    endedAt: local(-1, 22, 30),
  });
  await addInterval(database, {
    hostname: 'x.com',
    startedAt: local(0, 8, 15),
    endedAt: local(0, 8, 45),
  });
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

describe('weekly heatmap on the Reports page', () => {
  it('keeps an in-flow corner cell so each hour header sits above its own column', async () => {
    renderReports();
    const headers = within(await heatmapGrid()).getAllByRole('columnheader');

    expect(headers).toHaveLength(25);
    // An `sr-only` (absolutely positioned) corner drops out of the CSS grid and shifts every hour
    // one column left, so the corner must be a normal cell that only hides its text.
    expect(headers[0]).not.toHaveClass('sr-only');
    expect(headers[0]?.querySelector('.sr-only')).not.toBeNull();
    expect(headers[1]?.textContent).toBe(headers[1]?.textContent?.trim());
  });

  it('exposes a grid of seven weekday rows by 24 hour columns with a label per cell', async () => {
    renderReports();
    const grid = await heatmapGrid();

    const rowHeaders = within(grid)
      .getAllByRole('rowheader')
      .map((header) => header.textContent);
    const hourHeaders = within(grid).getAllByRole('columnheader').slice(1);
    expect(rowHeaders).toEqual([
      'Sun 03-15',
      'Mon 03-16',
      'Tue 03-17',
      'Wed 03-18',
      'Thu 03-19',
      'Fri 03-20',
      'Sat 03-21',
    ]);
    expect(hourHeaders.map((header) => header.textContent)).toEqual(
      Array.from({ length: 24 }, (_unused, hour) => String(hour).padStart(2, '0')),
    );
    const cells = within(grid).getAllByRole('gridcell');
    expect(cells).toHaveLength(7 * 24);
    expect(cells.every((cell) => cell.getAttribute('aria-label'))).toBe(true);
    expect(await cellNamed('Sun 03-15, 00:00: no time')).toBeInTheDocument();
  });

  it('says which controls apply and shows the legend', async () => {
    renderReports();
    await heatmapGrid();

    expect(
      screen.getByText(
        /Only the site and category filters apply here; the date range and the days of the week do not/,
      ),
    ).toBeInTheDocument();
    const legend = screen.getByRole('group', { name: 'Shading scale' });
    expect(
      within(legend)
        .getAllByRole('img')
        .map((swatch) => swatch.getAttribute('aria-label')),
    ).toEqual([
      'No time',
      'Level 1 of 5',
      'Level 2 of 5',
      'Level 3 of 5',
      'Level 4 of 5',
      'Level 5 of 5',
    ]);
  });

  it('shows a neutral message and an empty grid for a week without time', async () => {
    renderReports();
    await heatmapGrid();

    expect(screen.getByText('Nothing was recorded this week.')).toBeInTheDocument();
    const cells = within(await heatmapGrid()).getAllByRole('gridcell');
    expect(cells.every((cell) => cell.getAttribute('data-level') === '0')).toBe(true);
  });

  it('shows the peak line and shades cells by level, scaled to the busiest cell', async () => {
    const database = renderReports();
    await seedBusyTuesday(database);

    expect(
      await screen.findByText('Busiest hour: Tue 03-17 at 21:00, 01:00:00'),
    ).toBeInTheDocument();
    expect((await cellNamed('Tue 03-17, 21:00: 01:00:00')).getAttribute('data-level')).toBe('5');
    expect((await cellNamed('Tue 03-17, 22:00: 00:30:00')).getAttribute('data-level')).toBe('3');
    expect((await cellNamed('Wed 03-18, 08:00: 00:30:00')).getAttribute('data-level')).toBe('3');
  });

  it('shows the exact value of a cell on hover and on keyboard focus', async () => {
    const user = userEvent.setup();
    const database = renderReports();
    await seedBusyTuesday(database);
    const busy = await cellNamed('Tue 03-17, 21:00: 01:00:00');

    await user.hover(busy);
    expect(readout()).toHaveTextContent('Tue 03-17, 21:00: 01:00:00');
    expect(busy).toHaveAttribute('title', 'Tue 03-17, 21:00: 01:00:00');
    await user.unhover(busy);
    expect(readout()).toHaveTextContent('');

    // One tab stop for the whole grid: the first cell. The arrows move inside it from there.
    const stops = within(await heatmapGrid())
      .getAllByRole('gridcell')
      .filter((cell) => cell.getAttribute('tabindex') === '0');
    expect(stops.map((cell) => cell.getAttribute('aria-label'))).toEqual([
      'Sun 03-15, 00:00: no time',
    ]);
    act(() => stops[0]?.focus());
    expect(readout()).toHaveTextContent('Sun 03-15, 00:00: no time');
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(readout()).toHaveTextContent('Mon 03-16, 01:00: no time');
    await user.keyboard('{End}');
    expect(readout()).toHaveTextContent('Mon 03-16, 23:00: no time');
  });

  it('includes the interval in progress', async () => {
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'youtube.com', startedAt: local(0, 11, 45) },
    });
    renderReports();

    expect(await cellNamed('Wed 03-18, 11:00: 00:15:00')).toBeInTheDocument();
  });

  it('updates live when an interval is stored while the page is open', async () => {
    const database = renderReports();
    await heatmapGrid();

    await addInterval(database, {
      hostname: 'x.com',
      startedAt: local(0, 9),
      endedAt: local(0, 9, 20),
    });
    expect(await cellNamed('Wed 03-18, 09:00: 00:20:00')).toBeInTheDocument();
  });

  it('applies the site and category filters but not the date range or the day of the week', async () => {
    const user = userEvent.setup();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({
      hostnamePattern: 'x.com',
      displayName: 'X',
      enabled: true,
      categoryId: social.id,
    });
    const database = renderReports();
    await seedBusyTuesday(database);
    await cellNamed('Wed 03-18, 08:00: 00:30:00');

    await user.click(screen.getByRole('button', { name: 'Yesterday' }));
    await user.click(screen.getByRole('button', { name: 'Thu' }));
    expect(await cellNamed('Tue 03-17, 21:00: 01:00:00')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Category'), 'Social');
    await waitFor(() =>
      expect(
        screen.queryByRole('gridcell', { name: 'Tue 03-17, 21:00: 01:00:00' }),
      ).not.toBeInTheDocument(),
    );
    expect(await cellNamed('Wed 03-18, 08:00: 00:30:00')).toBeInTheDocument();
    expect(screen.getByText('Busiest hour: Wed 03-18 at 08:00, 00:30:00')).toBeInTheDocument();
  });

  it('replaces the hour and weekday charts and keeps the stacked daily chart and the tables', async () => {
    const user = userEvent.setup();
    const database = renderReports();
    await seedBusyTuesday(database);
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }));

    expect(await screen.findByRole('table', { name: 'Time per site' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Time per day, by category' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Time per day, by category' })).toBeInTheDocument();
    expect(screen.queryByText('Time by hour of day')).not.toBeInTheDocument();
    expect(screen.queryByText('Time by day of week')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Time by hour of day' })).not.toBeInTheDocument();
  });

  it('keeps the heatmap on screen when the selected range has no time', async () => {
    const database = renderReports();
    await seedBusyTuesday(database);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Today' }));
    await user.click(screen.getByRole('button', { name: 'Yesterday' }));

    expect(await cellNamed('Tue 03-17, 21:00: 01:00:00')).toBeInTheDocument();
  });
});
