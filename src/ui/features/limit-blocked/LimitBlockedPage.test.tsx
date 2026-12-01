import { render, screen, within } from '@testing-library/react';
import { applyLanguageOverride } from '@/platform/translate';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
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

function renderPage(limitId: string | null, database = createMemoryScreenTimeDatabase()) {
  installEnglishTranslations();
  render(
    <LimitBlockedPage limitId={limitId} database={database} readNow={() => NOW} timeZone="UTC" />,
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

  it('says a hard limit stays in place until it resets', async () => {
    const { database, limit } = await seedExhaustedLimit('hard');
    renderPage(limit.id, database);

    expect(await screen.findByText(/This is a hard limit/)).toBeInTheDocument();
    expect(screen.queryByText(/soft limit/)).not.toBeInTheDocument();
  });

  it('has no exit buttons yet and mentions that a block can come slightly late', async () => {
    const { database, limit } = await seedExhaustedLimit('soft');
    renderPage(limit.id, database);

    await screen.findByText(/This is a soft limit/);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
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
});
