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
    expect(within(row).getByText('5 min')).toBeInTheDocument();
    expect(await listLimits()).toMatchObject([
      {
        target: { kind: 'rule', id: rule.id },
        allowanceMinutes: 90,
        mode: 'soft',
        extraMinutes: 5,
        warningMinutes: 5,
      },
    ]);
  });

  it('stores no warning minutes when the field is left blank and shows the 80% default', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebook);
    await renderSection();
    await user.clear(await screen.findByLabelText('Minutes of warning before'));

    await fillForm(user, '30');

    const row = await findTargetRow('Facebook');
    expect(within(row).getByText('80%')).toBeInTheDocument();
    expect('warningMinutes' in (await listLimits())[0]!).toBe(false);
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

  it('offers a category in the dialog once Apply to is switched, dropping the site chosen', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebook);
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    await renderSection();
    await user.click(await screen.findByRole('button', { name: 'Create limit' }));
    const dialog = await screen.findByRole('dialog', { name: 'New daily limit' });
    await user.selectOptions(within(dialog).getByLabelText('Site'), 'Facebook (facebook.com)');

    await user.selectOptions(within(dialog).getByLabelText('Apply to'), 'Category');

    expect(within(dialog).getByLabelText('Category')).toHaveValue('');
    await user.selectOptions(within(dialog).getByLabelText('Category'), 'Social');
    await user.type(within(dialog).getByLabelText('Daily limit (min)'), '30');
    await user.click(within(dialog).getByRole('button', { name: 'Create limit' }));
    await waitFor(async () =>
      expect(await listLimits()).toMatchObject([{ target: { kind: 'category', id: category.id } }]),
    );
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

  it.each([
    ['abc', '"abc" is not valid for the warning'],
    ['0', '"0" is not valid for the warning'],
    ['30', 'A warning of 30 min must be below the daily limit'],
  ])('rejects the warning minutes %j naming what was typed', async (typed, message) => {
    const user = userEvent.setup();
    await addMonitoringRule(facebook);
    await renderSection();
    await user.clear(await screen.findByLabelText('Minutes of warning before'));
    await user.type(screen.getByLabelText('Minutes of warning before'), typed);

    await fillForm(user, '30');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(await listLimits()).toEqual([]);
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

  it('edits the allowance, warning and mode in a dialog, keeping what the limit applies to', async () => {
    const user = userEvent.setup();
    const { limit } = await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit limit for Facebook' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit limit' });
    expect(within(dialog).getByLabelText('Apply to')).toBeDisabled();
    expect(within(dialog).getByLabelText('Site')).toBeDisabled();
    await user.clear(within(dialog).getByLabelText('Daily limit (min)'));
    await user.type(within(dialog).getByLabelText('Daily limit (min)'), '45');
    await user.type(within(dialog).getByLabelText('Warn when time left (min)'), '10');
    await user.selectOptions(within(dialog).getByLabelText('Limit type'), 'Hard (blocks the site)');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(async () =>
      expect(await listLimits()).toMatchObject([
        { id: limit.id, allowanceMinutes: 45, mode: 'hard', warningMinutes: 10 },
      ]),
    );
    expect(await screen.findByText('45 min')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers the extra minutes only when editing a soft limit, not when creating one', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit limit for Facebook' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit limit' });
    await user.clear(within(dialog).getByLabelText('Extra minutes (soft)'));
    await user.type(within(dialog).getByLabelText('Extra minutes (soft)'), '121');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      '"121" is not valid for the extra minutes',
    );

    await user.selectOptions(within(dialog).getByLabelText('Limit type'), 'Hard (blocks the site)');
    expect(within(dialog).queryByLabelText('Extra minutes (soft)')).not.toBeInTheDocument();
  });

  it('creates no extra-minutes field in the new limit dialog', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebook);
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Create limit' }));

    const dialog = await screen.findByRole('dialog', { name: 'New daily limit' });
    expect(within(dialog).queryByLabelText('Extra minutes (soft)')).not.toBeInTheDocument();
  });

  it('keeps the legacy limit without warning minutes blank in the dialog', async () => {
    await seedSiteLimit();
    const user = userEvent.setup();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit limit for Facebook' }));

    const dialog = await screen.findByRole('dialog', { name: 'Edit limit' });
    expect(within(dialog).getByLabelText('Warn when time left (min)')).toHaveValue('');
  });

  it('keeps the dialog open and shows the error when the edit is invalid', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit limit for Facebook' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit limit' });
    await user.clear(within(dialog).getByLabelText('Daily limit (min)'));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'not a valid daily allowance',
    );
  });

  it('pauses and resumes a limit with the switch, dimming the paused row', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('switch', { name: 'Limit for Facebook is on' }));

    await waitFor(async () => expect((await listLimits())[0]?.enabled).toBe(false));
    expect(await findTargetRow('Facebook')).toHaveClass('opacity-60');

    await user.click(screen.getByRole('switch', { name: 'Limit for Facebook is on' }));
    await waitFor(async () =>
      expect(await findTargetRow('Facebook')).not.toHaveClass('opacity-60'),
    );
  });

  it('asks before deleting a limit and deletes it once confirmed', async () => {
    const user = userEvent.setup();
    await seedSiteLimit();
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Remove limit for Facebook' }));

    const dialog = await screen.findByRole('dialog', { name: 'Remove limit for Facebook?' });
    expect(within(dialog).getByText('The site is still monitored.')).toBeInTheDocument();
    expect(within(dialog).getByRole('note')).toHaveTextContent(
      'Without the limit, the site will no longer be blocked when the daily time is reached.',
    );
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
    expect(within(dialog).getByLabelText('Apply to')).toHaveValue('rule');
    await user.selectOptions(within(dialog).getByLabelText('Site'), 'Facebook (facebook.com)');
    await user.type(within(dialog).getByLabelText('Daily limit (min)'), '30');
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
    expect(await screen.findByText('10/60 min')).toBeInTheDocument();

    now += minutes(5);
    ticks.forEach((tick) => act(tick));

    expect(await screen.findByText('15/60 min')).toBeInTheDocument();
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

    expect(await screen.findByText('30/60 min')).toBeInTheDocument();
    expect(screen.queryByText('Exhausted')).not.toBeInTheDocument();
  });

  it('includes the interval in progress and updates live when it appears', async () => {
    await seedSiteLimit();
    const database = await renderSection();
    await screen.findByText('0/60 min');

    await saveTrackingState({
      focusedTab: null,
      openInterval: { hostname: 'facebook.com', startedAt: NOW - minutes(20) },
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
    });

    expect(await screen.findByText('20/60 min')).toBeInTheDocument();
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: NOW - minutes(50),
      endedAt: NOW - minutes(30),
    });
    expect(await screen.findByText('40/60 min')).toBeInTheDocument();
  });

  it('draws an exhausted limit with a full usage bar and the figures in the danger colour', async () => {
    const database = createMemoryScreenTimeDatabase();
    installEnglishTranslations();
    await seedSiteLimit({ allowanceMinutes: 30 });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: NOW - minutes(40),
      endedAt: NOW - minutes(5),
    });
    render(<LimitsSection database={database} readNow={() => NOW} timeZone="UTC" />);

    expect(await screen.findByText('35/30 min')).toHaveClass('text-destructive');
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

    expect(await screen.findByText('35/120 min')).toBeInTheDocument();
  });
});
