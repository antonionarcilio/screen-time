import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addInterval } from '@/storage/interval-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { createFakeClock } from '@/testing/fake-clock';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { PopupPage } from './PopupPage';

const at = (hour: number, minute = 0) => new Date(2026, 0, 15, hour, minute).getTime();

function showActiveTab(url: string | undefined, title?: string) {
  fakeBrowser.tabs.query = (async () =>
    url === undefined ? [] : [{ id: 1, url, title }]) as never;
}

function renderPopup() {
  installEnglishTranslations();
  const database = createMemoryScreenTimeDatabase();
  const clock = createFakeClock(at(18));
  render(<PopupPage database={database} readNow={clock.now} />);
  return { database, clock };
}

describe('PopupPage with data', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the total and the top sites with duration and share, open interval included', async () => {
    showActiveTab(undefined);
    const { database } = renderPopup();
    await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: true,
    });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: at(9),
      endedAt: at(10, 30),
    });
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: at(11),
      endedAt: at(11, 30),
    });
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'youtube.com', startedAt: at(17, 30) },
    });

    expect(await screen.findByText('02:30:00')).toBeInTheDocument();
    expect(screen.getByText('Facebook')).toBeInTheDocument();
    expect(screen.getByText('01:30:00 · 60%')).toBeInTheDocument();
    expect(screen.getByText('youtube.com')).toBeInTheDocument();
    expect(screen.getByText('01:00:00 · 40%')).toBeInTheDocument();
  });

  it('shows the seconds of the interval in progress running every second', async () => {
    // Only the interval timers are faked: waitFor and findBy poll with setTimeout.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    showActiveTab(undefined);
    const { clock } = renderPopup();
    await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: true,
    });
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'facebook.com', startedAt: at(17, 59) },
    });
    expect(await screen.findAllByText('00:01:00')).not.toHaveLength(0);

    clock.advance(1_000);
    act(() => vi.advanceTimersByTime(1_000));
    expect((await screen.findAllByText('00:01:01')).length).toBeGreaterThan(0);

    clock.advance(1_000);
    act(() => vi.advanceTimersByTime(1_000));
    expect((await screen.findAllByText('00:01:02')).length).toBeGreaterThan(0);
  });

  it('opens the full options page', async () => {
    showActiveTab(undefined);
    const openOptionsPage = vi.fn(async () => {});
    fakeBrowser.runtime.openOptionsPage = openOptionsPage as never;
    renderPopup();

    await userEvent.click(await screen.findByRole('button', { name: 'Open full page' }));

    expect(openOptionsPage).toHaveBeenCalledOnce();
  });
});

describe('PopupPage empty states', () => {
  it('guides the user when no rule exists and adds the current site as a rule', async () => {
    showActiveTab('https://www.Facebook.com/home?private=1');
    renderPopup();
    expect(await screen.findByText(/No sites are monitored yet/)).toBeInTheDocument();

    await userEvent.click(await screen.findByRole('button', { name: 'Monitor facebook.com' }));

    expect(await listMonitoringRules()).toMatchObject([
      { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true },
    ]);
    expect(screen.queryByRole('button', { name: 'Monitor facebook.com' })).not.toBeInTheDocument();
    expect(await screen.findByText(/Nothing recorded yet today/)).toBeInTheDocument();
  });

  it('shows the no-data state when rules exist but nothing was recorded today', async () => {
    showActiveTab('https://example.org/');
    await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: true,
    });
    renderPopup();

    expect(await screen.findByText(/Nothing recorded yet today/)).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Monitor example.org' })).toBeInTheDocument();
  });

  it('does not offer to add a site that cannot be monitored or is already covered', async () => {
    showActiveTab('chrome://extensions');
    renderPopup();
    expect(await screen.findByText(/No sites are monitored yet/)).toBeInTheDocument();
    // Let the active-tab lookup settle, otherwise "absent" would be true only because it is still loading.
    await act(async () => {});
    expect(screen.queryByRole('button', { name: /^Monitor / })).not.toBeInTheDocument();
  });

  it('does not offer a site already covered by a rule', async () => {
    showActiveTab('https://m.facebook.com/');
    await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: false,
    });
    renderPopup();
    expect(await screen.findByText(/Nothing recorded yet today/)).toBeInTheDocument();
    // Let the active-tab lookup settle, otherwise "absent" would be true only because it is still loading.
    await act(async () => {});
    expect(screen.queryByRole('button', { name: /^Monitor / })).not.toBeInTheDocument();
  });
});

describe('PopupPage rule naming', () => {
  async function addCurrentSiteAndListRules(buttonName: string) {
    renderPopup();
    await userEvent.click(await screen.findByRole('button', { name: buttonName }));
    await screen.findByText(/Nothing recorded yet today/);
    return listMonitoringRules();
  }

  it('names a known site with its dictionary name even when the tab has a title', async () => {
    showActiveTab('https://www.youtube.com/watch?v=1', '(3) Some video - YouTube');
    expect(await addCurrentSiteAndListRules('Monitor youtube.com')).toMatchObject([
      { hostnamePattern: 'youtube.com', displayName: 'YouTube' },
    ]);
  });

  it('uses a short clean tab title for an unknown site', async () => {
    showActiveTab('https://some-shop.example/', '  Some Shop - Deals  ');
    expect(await addCurrentSiteAndListRules('Monitor some-shop.example')).toMatchObject([
      { hostnamePattern: 'some-shop.example', displayName: 'Some Shop - Deals' },
    ]);
  });

  it.each([
    ['empty', '   '],
    ['too long', 'x'.repeat(81)],
    ['URL-looking', 'https://some-shop.example/path?q=1'],
  ])('ignores a %s tab title and uses the generic name', async (_label, title) => {
    showActiveTab('https://some-shop.example/', title);
    expect(await addCurrentSiteAndListRules('Monitor some-shop.example')).toMatchObject([
      { hostnamePattern: 'some-shop.example', displayName: 'Some Shop' },
    ]);
  });
});
