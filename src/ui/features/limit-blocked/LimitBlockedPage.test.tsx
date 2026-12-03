import { render, screen, waitFor, within } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import userEvent from '@testing-library/user-event';
import { applyLanguageOverride } from '@/platform/translate';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
import { listOverridesOfDay } from '@/storage/limit-override-repository';
import { addLimit, removeLimit } from '@/storage/limit-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { LimitBlockedPage } from './LimitBlockedPage';

const NOW = Date.UTC(2026, 0, 15, 18);
const minutes = (count: number) => count * 60_000;

async function seedExhaustedLimit(mode: 'soft' | 'hard', usedMinutes = 65) {
  const database = createMemoryScreenTimeDatabase();
  const rule = await addMonitoringRule({
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    enabled: true,
  });
  const limit = await addLimit({
    target: { kind: 'rule', id: rule.id },
    allowanceMinutes: 60,
    mode,
    enabled: true,
  });
  const startedAt = NOW - minutes(usedMinutes);
  await addInterval(database, { hostname: 'facebook.com', startedAt, endedAt: NOW });
  return { database, limit };
}

function renderPage(
  limitId: string | null,
  database = createMemoryScreenTimeDatabase(),
  exit: { originalAddress?: string | null; navigate?: (address: string) => void } = {},
) {
  installEnglishTranslations();
  render(
    <LimitBlockedPage
      limitId={limitId}
      database={database}
      readNow={() => NOW}
      timeZone="UTC"
      {...exit}
    />,
  );
}

function factValue(label: string): string {
  const term = screen.getByText(label, { selector: 'dt' });
  return term.nextElementSibling?.textContent ?? '';
}

// Seam 2: the block page over seeded limits, rules and intervals.
describe('LimitBlockedPage', () => {
  it('shows which limit was reached, the allowance, the usage and the reset time for a soft limit', async () => {
    const { database, limit } = await seedExhaustedLimit('soft');
    renderPage(limit.id, database);

    expect(
      await screen.findByText('You have used up your daily time on Facebook.'),
    ).toBeInTheDocument();
    expect(factValue('Limit')).toBe('Facebook');
    expect(factValue('Daily allowance')).toBe('1h');
    expect(factValue('Used today')).toBe('1h 5min');
    expect(factValue('Resets')).toBe('At midnight (00:00 on 2026-01-16)');
    expect(screen.getByText(/This is a soft limit/)).toBeInTheDocument();
  });

  it('shows the usage against the allowance as a progress bar capped at 100%', async () => {
    const { database, limit } = await seedExhaustedLimit('soft', 30);
    renderPage(limit.id, database);

    const bar = await screen.findByRole('progressbar', { name: 'Used today' });
    expect(bar).toHaveAttribute('aria-valuenow', '50');
  });

  it('caps the progress bar at 100% when the usage went past the allowance', async () => {
    const { database, limit } = await seedExhaustedLimit('hard', 90);
    renderPage(limit.id, database);

    const bar = await screen.findByRole('progressbar', { name: 'Used today' });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
  });

  it('says a hard limit stays in place until it resets', async () => {
    const { database, limit } = await seedExhaustedLimit('hard');
    renderPage(limit.id, database);

    expect(await screen.findByText(/This is a hard limit/)).toBeInTheDocument();
    expect(screen.queryByText(/soft limit/)).not.toBeInTheDocument();
  });

  it('mentions that a block can come slightly late', async () => {
    const { database, limit } = await seedExhaustedLimit('soft');
    renderPage(limit.id, database);

    await screen.findByText(/This is a soft limit/);
    expect(screen.getByText(/up to about 30 seconds/)).toBeInTheDocument();
  });

  it('is a labelled main landmark with a heading', async () => {
    const { database, limit } = await seedExhaustedLimit('soft');
    renderPage(limit.id, database);

    const main = await screen.findByRole('main', { name: 'Daily limit reached' });
    expect(within(main).getByRole('heading', { level: 1 })).toHaveTextContent(
      'Daily limit reached',
    );
  });

  it('follows the language chosen in the settings', async () => {
    const { database, limit } = await seedExhaustedLimit('hard');
    installEnglishTranslations();
    applyLanguageOverride('pt_BR');
    render(
      <LimitBlockedPage
        limitId={limit.id}
        database={database}
        readNow={() => NOW}
        timeZone="UTC"
      />,
    );

    expect(
      await screen.findByRole('heading', { name: 'Limite diário atingido' }),
    ).toBeInTheDocument();
    await screen.findByText('Usado hoje', { selector: 'dt' });
    expect(factValue('Usado hoje')).toBe('1h 5min');
  });

  it('says so when the limit is gone or the address names none', async () => {
    const { database, limit } = await seedExhaustedLimit('soft');
    await removeLimit(limit.id);
    renderPage(limit.id, database);

    expect(await screen.findByText(/no longer exists/)).toBeInTheDocument();
  });

  it('treats a missing limit id like an unknown limit', async () => {
    renderPage(null);

    expect(await screen.findByText(/no longer exists/)).toBeInTheDocument();
  });

  it('says a category limit was reached and names the category, not a site', async () => {
    const database = createMemoryScreenTimeDatabase();
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: true,
      categoryId: category.id,
    });
    const limit = await addLimit({
      target: { kind: 'category', id: category.id },
      allowanceMinutes: 60,
      mode: 'hard',
      enabled: true,
    });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: NOW - minutes(70),
      endedAt: NOW,
    });

    renderPage(limit.id, database);

    expect(
      await screen.findByText('You have used up the daily time of the category Social.'),
    ).toBeInTheDocument();
    expect(factValue('Limit')).toBe('Category: Social');
    expect(factValue('Used today')).toBe('1h 10min');
  });

  it('keeps naming the site, with no mention of a category, for a site limit', async () => {
    const { database, limit } = await seedExhaustedLimit('soft');
    renderPage(limit.id, database);

    await screen.findByText('You have used up your daily time on Facebook.');
    expect(screen.queryByText(/category/i)).not.toBeInTheDocument();
  });

  describe('exits', () => {
    const today = '2026-01-15';

    async function chooseExit(buttonName: string, address: string | null, mode = 'soft' as const) {
      const { database, limit } = await seedExhaustedLimit(mode);
      const navigate = vi.fn();
      renderPage(limit.id, database, { originalAddress: address, navigate });
      await userEvent.click(await screen.findByRole('button', { name: buttonName }));
      return { navigate, limit };
    }

    it('offers "more 5 minutes" and "ignore for today" on a soft limit, and none on a hard one', async () => {
      const soft = await seedExhaustedLimit('soft');
      renderPage(soft.limit.id, soft.database);
      expect(await screen.findByRole('button', { name: 'More 5 minutes' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Ignore for today' })).toBeEnabled();
    });

    it('offers no exits on a hard limit and states when it resets', async () => {
      const hard = await seedExhaustedLimit('hard');
      renderPage(hard.limit.id, hard.database);

      await screen.findByText(/This is a hard limit/);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.getByText(/resets at midnight \(00:00 on 2026-01-16\)/)).toBeInTheDocument();
    });

    it('records the extra minutes and returns to the carried address', async () => {
      const { navigate, limit } = await chooseExit(
        'More 5 minutes',
        'https://facebook.com/groups/1',
      );

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('https://facebook.com/groups/1'));
      expect(await listOverridesOfDay(today)).toEqual([
        { limitId: limit.id, day: today, kind: 'extra-minutes' },
      ]);
      // The original address stays in the page address: nothing the extension stores holds it.
      expect(JSON.stringify(await fakeBrowser.storage.local.get())).not.toContain('groups/1');
    });

    it('records ignore for today and returns to the carried address', async () => {
      const { navigate, limit } = await chooseExit('Ignore for today', 'http://facebook.com/a');

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('http://facebook.com/a'));
      expect(await listOverridesOfDay(today)).toEqual([
        { limitId: limit.id, day: today, kind: 'ignore-for-today' },
      ]);
    });

    it('is operable with the keyboard', async () => {
      const { database, limit } = await seedExhaustedLimit('soft');
      const navigate = vi.fn();
      renderPage(limit.id, database, { originalAddress: 'https://facebook.com/', navigate });
      await screen.findByRole('button', { name: 'More 5 minutes' });

      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'More 5 minutes' })).toHaveFocus();
      await userEvent.keyboard('{Enter}');

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('https://facebook.com/'));
    });

    it('returns to a site of the category when a category limit has no valid carried address', async () => {
      const database = createMemoryScreenTimeDatabase();
      const category = await addCategory({ name: 'Social', color: '#4f46e5' });
      await addMonitoringRule({
        hostnamePattern: 'facebook.com',
        displayName: 'Facebook',
        enabled: true,
        categoryId: category.id,
      });
      const limit = await addLimit({
        target: { kind: 'category', id: category.id },
        allowanceMinutes: 60,
        mode: 'soft',
        enabled: true,
      });
      await addInterval(database, {
        hostname: 'facebook.com',
        startedAt: NOW - minutes(70),
        endedAt: NOW,
      });
      const navigate = vi.fn();
      renderPage(limit.id, database, { originalAddress: null, navigate });

      await userEvent.click(await screen.findByRole('button', { name: 'Ignore for today' }));

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('https://facebook.com/'));
    });

    it.each([
      'javascript:alert(1)',
      'data:text/html,<b>hi</b>',
      'chrome-extension://abc/x.html',
      'file:///etc/passwd',
      'ftp://facebook.com/',
      'not a url',
      null,
      '',
    ])('falls back to the home page of the blocked site for %s', async (address) => {
      const { navigate } = await chooseExit('Ignore for today', address);

      await waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
      expect(navigate).toHaveBeenCalledWith('https://facebook.com/');
    });
  });
});
