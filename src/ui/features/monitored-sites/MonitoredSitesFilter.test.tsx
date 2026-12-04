import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addCategory } from '@/storage/category-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { MonitoredSitesSection } from './MonitoredSitesSection';

const NOW = Date.UTC(2026, 0, 10);

async function seed() {
  const work = await addCategory({ name: 'Work', color: '#16724e' });
  await addMonitoringRule({
    hostnamePattern: 'github.com',
    displayName: 'GitHub',
    enabled: true,
    categoryId: work.id,
  });
  await addMonitoringRule({
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    enabled: true,
  });
  await addMonitoringRule({
    hostnamePattern: 'm.facebook.com',
    displayName: 'Facebook mobile',
    enabled: true,
  });
  return work;
}

async function renderSection(database = createMemoryScreenTimeDatabase()) {
  installEnglishTranslations();
  stubResizeObserver();
  render(<MonitoredSitesSection database={database} />);
  await screen.findByRole('button', { name: 'Add site' });
  return database;
}

const tableRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

describe('Monitored sites search and category filter', () => {
  it('narrows the table as the user types and says so when nothing matches', async () => {
    const user = userEvent.setup();
    await seed();
    await renderSection();
    expect(tableRows()).toHaveLength(3);

    await user.type(screen.getByRole('searchbox', { name: 'Search site' }), 'git');
    expect(tableRows()).toHaveLength(1);
    expect(screen.getByText('GitHub')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Search site' }), 'zzz');
    expect(screen.getByText('No site matches the search or the filter.')).toBeInTheDocument();
  });

  it('filters by category, including uncategorized', async () => {
    const user = userEvent.setup();
    await seed();
    await renderSection();
    const filter = screen.getByRole('combobox', { name: 'Filter by category' });

    await user.selectOptions(filter, 'Category: Work');
    expect(tableRows()).toHaveLength(1);

    await user.selectOptions(filter, 'Category: Uncategorized');
    expect(tableRows()).toHaveLength(2);

    await user.selectOptions(filter, 'Category: All');
    expect(tableRows()).toHaveLength(3);
  });

  it('does not show the toolbar before there is any site', async () => {
    await renderSection();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });
});

describe('removing a site', () => {
  async function removeFacebook(options: { clearKeepHistory: boolean }) {
    const user = userEvent.setup();
    await seed();
    const database = await renderSection();
    await database.intervals.bulkAdd([
      { hostname: 'facebook.com', startedAt: NOW, endedAt: NOW + 5_000 },
      { hostname: 'm.facebook.com', startedAt: NOW + 10_000, endedAt: NOW + 15_000 },
    ] as never);
    await user.click(screen.getByRole('button', { name: 'Remove Facebook' }));
    const dialog = within(screen.getByRole('dialog'));
    if (options.clearKeepHistory)
      await user.click(dialog.getByLabelText('Keep history in reports'));
    await user.click(dialog.getByRole('button', { name: 'Remove site' }));
    await screen.findByText('Facebook mobile');
    return database;
  }

  it('always asks first, naming the domain, with the history kept by default', async () => {
    const user = userEvent.setup();
    await seed();
    await renderSection();

    await user.click(screen.getByRole('button', { name: 'Remove Facebook' }));

    expect(screen.getByRole('dialog', { name: 'Remove facebook.com?' })).toBeInTheDocument();
    expect(screen.getByLabelText('Keep history in reports')).toBeChecked();
    expect(await listMonitoringRules()).toHaveLength(3);
  });

  it('keeps the recorded intervals by default', async () => {
    const database = await removeFacebook({ clearKeepHistory: false });
    expect(await database.intervals.count()).toBe(2);
  });

  it('deletes the intervals of the site when "Keep history in reports" is cleared', async () => {
    const database = await removeFacebook({ clearKeepHistory: true });
    expect((await database.intervals.toArray()).map(({ hostname }) => hostname)).toEqual([
      'm.facebook.com',
    ]);
  });

  it('warns that the history goes only when it is not kept', async () => {
    const user = userEvent.setup();
    await seed();
    await renderSection();

    await user.click(screen.getByRole('button', { name: 'Remove Facebook' }));
    expect(screen.getByRole('alert')).not.toHaveTextContent('usage history');
    await user.click(screen.getByLabelText('Keep history in reports'));
    expect(screen.getByRole('alert')).toHaveTextContent('usage history');
  });
});
