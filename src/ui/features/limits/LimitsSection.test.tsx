import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
import { addLimit, listLimits } from '@/storage/limit-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { LimitsSection } from './LimitsSection';

const NOW = Date.UTC(2026, 0, 15, 18);
const minutes = (count: number) => count * 60_000;
const facebook = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

async function renderSection() {
  installEnglishTranslations();
  stubResizeObserver();
  const database = createMemoryScreenTimeDatabase();
  render(<LimitsSection database={database} readNow={() => NOW} timeZone="UTC" />);
  await waitFor(() => expect(screen.queryByText('Loading limits...')).not.toBeInTheDocument());
  return database;
}

async function seedSiteLimit(overrides: Record<string, unknown> = {}) {
  const rule = await addMonitoringRule(facebook);
  const limit = await addLimit({
    target: { kind: 'rule', id: rule.id },
    allowanceMinutes: 60,
    mode: 'soft',
    enabled: true,
    ...overrides,
  });
  return { rule, limit };
}

// The name sits in a span so the row can carry its badges next to it.
const findTargetRow = async (name: string) =>
  (await screen.findByText(name, { selector: 'td span' })).closest('tr')!;

async function fillForm(user: ReturnType<typeof userEvent.setup>, allowance: string) {
  await user.selectOptions(
    await screen.findByLabelText('Site or category'),
    'Facebook (facebook.com)',
  );
  if (allowance !== '')
    await user.type(screen.getByLabelText('Daily allowance (minutes)'), allowance);
  await user.click(screen.getByRole('button', { name: 'Add limit' }));
}

describe('LimitsSection', () => {
  it('asks to add a site or category first when there is nothing to limit', async () => {
    await renderSection();

    expect(await screen.findByText(/Add a monitored site or a category first/)).toBeInTheDocument();
  });

  it('offers only the existing sites and categories, never a free-text hostname', async () => {
    await addMonitoringRule(facebook);
    await addCategory({ name: 'Social', color: '#4f46e5' });
    await renderSection();

    const select = await screen.findByLabelText('Site or category');
    const options = within(select)
      .getAllByRole('option')
      .map((option) => option.textContent);

    expect(options).toEqual(['Choose a site or category', 'Facebook (facebook.com)', 'Social']);
    expect(screen.queryByRole('textbox', { name: /hostname/i })).not.toBeInTheDocument();
  });

  it('adds a limit for a site and shows it with its allowance as hours and minutes', async () => {
    const user = userEvent.setup();
    const { rule } = { rule: await addMonitoringRule(facebook) };
    await renderSection();

    await fillForm(user, '90');

    const row = await findTargetRow('Facebook');
    expect(within(row).getByText('1h 30min')).toBeInTheDocument();
    expect(within(row).getByText('Soft')).toBeInTheDocument();
    expect(within(row).getByText('5min')).toBeInTheDocument();
    expect(await listLimits()).toMatchObject([
      {
        target: { kind: 'rule', id: rule.id },
        allowanceMinutes: 90,
        mode: 'soft',
        extraMinutes: 5,
      },
    ]);
  });

  it('adds a limit for a category', async () => {
    const user = userEvent.setup();
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    await renderSection();

    await user.selectOptions(await screen.findByLabelText('Site or category'), 'Social');
    await user.type(screen.getByLabelText('Daily allowance (minutes)'), '30');
    await user.click(screen.getByRole('button', { name: 'Add limit' }));

    expect(await findTargetRow('Social')).toBeInTheDocument();
    expect(await listLimits()).toMatchObject([{ target: { kind: 'category', id: category.id } }]);
  });

  it.each(['0', '1441', '1.5', 'abc', ''])(
    'rejects the allowance %j naming what was typed and what is expected',
    async (typed) => {
      const user = userEvent.setup();
      await addMonitoringRule(facebook);
      await renderSection();

      await fillForm(user, typed);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        `"${typed}" is not a valid daily allowance. Enter a whole number of minutes from 1 to 1440.`,
      );
      expect(await listLimits()).toEqual([]);
    },
  );

  it('rejects invalid extra minutes naming what was typed', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebook);
    await renderSection();
    await user.clear(await screen.findByLabelText('Extra minutes (soft)'));
    await user.type(screen.getByLabelText('Extra minutes (soft)'), '121');

    await fillForm(user, '60');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '"121" is not valid for the extra minutes',
    );
  });

  it('allows only one limit per target', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();
    await findTargetRow('Facebook');

    await fillForm(user, '30');

    expect(await screen.findByRole('alert')).toHaveTextContent('Facebook already has a limit');
    expect(await listLimits()).toHaveLength(1);
  });

  it('edits the allowance, the mode and the extra minutes in a dialog, keeping the target', async () => {
    const user = userEvent.setup();
    const { limit } = await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit limit for Facebook' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit limit' });
    expect(within(dialog).getByLabelText('Site or category')).toBeDisabled();
    await user.clear(within(dialog).getByLabelText('Daily allowance (minutes)'));
    await user.type(within(dialog).getByLabelText('Daily allowance (minutes)'), '45');
    await user.selectOptions(within(dialog).getByLabelText('Block type'), 'Hard');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(async () =>
      expect(await listLimits()).toMatchObject([
        { id: limit.id, allowanceMinutes: 45, mode: 'hard' },
      ]),
    );
    expect(await screen.findByText('45min')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the dialog open and shows the error when the edit is invalid', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit limit for Facebook' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit limit' });
    await user.clear(within(dialog).getByLabelText('Daily allowance (minutes)'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'not a valid daily allowance',
    );
  });

  it('pauses and resumes a limit with the switch and marks it as paused', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('switch', { name: 'Limit for Facebook is on' }));

    expect(await screen.findByText('Paused')).toBeInTheDocument();
    expect((await listLimits())[0]?.enabled).toBe(false);

    await user.click(screen.getByRole('switch', { name: 'Limit for Facebook is on' }));
    await waitFor(() => expect(screen.queryByText('Paused')).not.toBeInTheDocument());
  });

  it('asks before deleting a limit and deletes it once confirmed', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Remove limit for Facebook' }));

    const dialog = await screen.findByRole('dialog', { name: 'Remove limit for Facebook?' });
    expect(await listLimits()).toHaveLength(1);
    await user.click(within(dialog).getByRole('button', { name: 'Remove limit' }));

    expect(await screen.findByText('No limits yet')).toBeInTheDocument();
    expect(await listLimits()).toEqual([]);
  });

  it('keeps the limit when the deletion is cancelled', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Remove limit for Facebook' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await listLimits()).toHaveLength(1);
  });

  it('offers to create the first limit from the empty state, in a dialog', async () => {
    const user = userEvent.setup();
    const rule = await addMonitoringRule(facebook);
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Create limit' }));
    const dialog = await screen.findByRole('dialog', { name: 'New daily limit' });
    await user.selectOptions(
      within(dialog).getByLabelText('Site or category'),
      'Facebook (facebook.com)',
    );
    await user.type(within(dialog).getByLabelText('Daily allowance (minutes)'), '30');
    await user.click(within(dialog).getByRole('button', { name: 'Create limit' }));

    await waitFor(async () =>
      expect(await listLimits()).toMatchObject([
        { target: { kind: 'rule', id: rule.id }, allowanceMinutes: 30 },
      ]),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('LimitsSection usage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('grows with the clock while an interval is in progress', async () => {
    // Fake timers would also freeze waitFor's polling, so capture the tick callback instead.
    const ticks: (() => void)[] = [];
    const realSetInterval = globalThis.setInterval;
    vi.spyOn(globalThis, 'setInterval').mockImplementation(((
      callback: () => void,
      delay?: number,
    ) => {
      if (delay === 5_000) ticks.push(callback);
      return realSetInterval(callback, delay);
    }) as never);
    let now = NOW;
    installEnglishTranslations();
    await seedSiteLimit();
    await saveTrackingState({
      focusedTab: null,
      openInterval: { hostname: 'facebook.com', startedAt: NOW - minutes(10) },
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
    });
    render(
      <LimitsSection
        database={createMemoryScreenTimeDatabase()}
        readNow={() => now}
        timeZone="UTC"
      />,
    );
    expect(await screen.findByText('10min of 1h')).toBeInTheDocument();

    now += minutes(5);
    ticks.forEach((tick) => act(tick));

    expect(await screen.findByText('15min of 1h')).toBeInTheDocument();
  });

  it('shows today usage of the site against the allowance, subdomains included', async () => {
    const database = createMemoryScreenTimeDatabase();
    installEnglishTranslations();
    await seedSiteLimit();
    await addInterval(database, {
      hostname: 'm.facebook.com',
      startedAt: NOW - minutes(60),
      endedAt: NOW - minutes(30),
    });
    render(<LimitsSection database={database} readNow={() => NOW} timeZone="UTC" />);

    expect(await screen.findByText('30min of 1h')).toBeInTheDocument();
    expect(screen.queryByText('Exhausted')).not.toBeInTheDocument();
  });

  it('includes the interval in progress and updates live when it appears', async () => {
    await seedSiteLimit();
    const database = await renderSection();
    await screen.findByText('<1 min of 1h');

    await saveTrackingState({
      focusedTab: null,
      openInterval: { hostname: 'facebook.com', startedAt: NOW - minutes(20) },
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
    });

    expect(await screen.findByText('20min of 1h')).toBeInTheDocument();
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: NOW - minutes(50),
      endedAt: NOW - minutes(30),
    });
    expect(await screen.findByText('40min of 1h')).toBeInTheDocument();
  });

  it('marks an exhausted limit, and a paused one only as paused', async () => {
    const database = createMemoryScreenTimeDatabase();
    installEnglishTranslations();
    await seedSiteLimit({ allowanceMinutes: 30 });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: NOW - minutes(40),
      endedAt: NOW - minutes(5),
    });
    render(<LimitsSection database={database} readNow={() => NOW} timeZone="UTC" />);

    expect(await screen.findByText('Exhausted')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('switch', { name: 'Limit for Facebook is on' }));
    expect(await screen.findByText('Paused')).toBeInTheDocument();
    expect(screen.queryByText('Exhausted')).not.toBeInTheDocument();
  });

  it('sums the sites of a category limit', async () => {
    const database = createMemoryScreenTimeDatabase();
    installEnglishTranslations();
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({ ...facebook, categoryId: category.id });
    await addMonitoringRule({
      hostnamePattern: 'reddit.com',
      displayName: 'Reddit',
      enabled: true,
      categoryId: category.id,
    });
    await addLimit({
      target: { kind: 'category', id: category.id },
      allowanceMinutes: 120,
      mode: 'hard',
      enabled: true,
    });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: NOW - minutes(100),
      endedAt: NOW - minutes(80),
    });
    await addInterval(database, {
      hostname: 'reddit.com',
      startedAt: NOW - minutes(60),
      endedAt: NOW - minutes(45),
    });
    render(<LimitsSection database={database} readNow={() => NOW} timeZone="UTC" />);

    expect(await screen.findByText('35min of 2h')).toBeInTheDocument();
  });
});
