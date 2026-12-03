import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { readLocalTimeZone } from '@/platform/time-zone';
import { addInterval } from '@/storage/interval-repository';
import { listLimits } from '@/storage/limit-repository';
import { listOverridesOfDay } from '@/storage/limit-override-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { createFakeClock } from '@/testing/fake-clock';
import { installEnglishTranslations } from '@/testing/install-translations';
import { addSiteLimit } from '@/testing/limit-world';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { PopupPage } from './PopupPage';

const at = (hour: number, minute = 0, day = 15) => new Date(2026, 0, day, hour, minute).getTime();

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

async function addYoutube() {
  await addMonitoringRule({
    hostnamePattern: 'youtube.com',
    displayName: 'YouTube',
    enabled: true,
  });
}

describe('PopupPage Active site card', () => {
  it('shows what is left of the limit of the focused tab site, the open interval included', async () => {
    showActiveTab('https://www.youtube.com/watch?v=1');
    const { database } = renderPopup();
    await addYoutube();
    await addSiteLimit('youtube.com', { allowanceMinutes: 60 });
    await addInterval(database, { hostname: 'youtube.com', startedAt: at(9), endedAt: at(9, 30) });
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'youtube.com', startedAt: at(17, 50) },
    });

    expect(await screen.findByText('20:00')).toBeInTheDocument();
    expect(screen.getByText('youtube.com')).toBeInTheDocument();
    expect(screen.getByText('40:00')).toBeInTheDocument();
  });

  it('counts the open interval second by second', async () => {
    // Only the interval timers are faked: waitFor and findBy poll with setTimeout.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    showActiveTab('https://youtube.com/');
    const { clock } = renderPopup();
    await addYoutube();
    await addSiteLimit('youtube.com', { allowanceMinutes: 60 });
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'youtube.com', startedAt: at(17, 59) },
    });
    expect(await screen.findByText('59:00')).toBeInTheDocument();

    clock.advance(1_000);
    act(() => vi.advanceTimersByTime(1_000));
    expect(await screen.findByText('58:59')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('shows no card when the focused tab cannot be monitored, and keeps the rest', async () => {
    showActiveTab('chrome://extensions');
    renderPopup();
    expect(await screen.findByRole('tab', { name: 'Today' })).toBeInTheDocument();
    expect(screen.queryByText('Remaining today')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open panel' })).toBeInTheDocument();
  });
});

describe('PopupPage limit editor', () => {
  async function openEditor() {
    showActiveTab('https://youtube.com/');
    renderPopup();
    await addYoutube();
    await addSiteLimit('youtube.com', { allowanceMinutes: 60 });
    await userEvent.click(await screen.findByRole('button', { name: 'Edit limit' }));
  }

  it('saves new minutes to the stored limit and returns to the card', async () => {
    await openEditor();
    await userEvent.click(screen.getByRole('button', { name: '2h' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Site limit · 2h · Soft')).toBeInTheDocument();
    expect((await listLimits())[0]).toMatchObject({ allowanceMinutes: 120, mode: 'soft' });
  });

  it('leaves the stored limit alone on cancel', async () => {
    await openEditor();
    await userEvent.click(screen.getByRole('button', { name: '15min' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('Site limit · 1h · Soft')).toBeInTheDocument();
    expect((await listLimits())[0]).toMatchObject({ allowanceMinutes: 60 });
  });

  it('removes the limit and shows the card without one', async () => {
    await openEditor();
    await userEvent.click(screen.getByRole('button', { name: 'Remove limit' }));

    expect(await screen.findByRole('button', { name: 'Set daily limit' })).toBeInTheDocument();
    expect(await listLimits()).toEqual([]);
  });

  it('creates a soft limit for a site that had none', async () => {
    showActiveTab('https://youtube.com/');
    renderPopup();
    await addYoutube();
    await userEvent.click(await screen.findByRole('button', { name: 'Set daily limit' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Site limit · 30min · Soft')).toBeInTheDocument();
    expect((await listLimits())[0]).toMatchObject({ allowanceMinutes: 30, mode: 'soft' });
  });

  it('opens the Options page from "More options"', async () => {
    const openOptionsPage = vi.fn(async () => {});
    fakeBrowser.runtime.openOptionsPage = openOptionsPage as never;
    await openEditor();
    await userEvent.click(screen.getByRole('button', { name: 'More options' }));
    expect(openOptionsPage).toHaveBeenCalledOnce();
  });
});

describe('PopupPage exhausted limit', () => {
  async function exhaustYoutube(mode: 'soft' | 'hard') {
    showActiveTab('https://youtube.com/');
    const { database } = renderPopup();
    await addYoutube();
    await addSiteLimit('youtube.com', { allowanceMinutes: 30, mode, extraMinutes: 10 });
    await addInterval(database, { hostname: 'youtube.com', startedAt: at(9), endedAt: at(9, 35) });
  }

  it('grants the limit extra minutes as an Override and leaves the exhausted state', async () => {
    await exhaustYoutube('soft');
    await userEvent.click(await screen.findByRole('button', { name: 'More 10 min' }));

    expect(await screen.findByText('Near the limit')).toBeInTheDocument();
    const day = localDayOf(at(18), readLocalTimeZone());
    expect(await listOverridesOfDay(day)).toMatchObject([{ kind: 'extra-minutes', day }]);
  });

  it('ignores the limit for today as an Override', async () => {
    await exhaustYoutube('soft');
    await userEvent.click(await screen.findByRole('button', { name: 'Ignore for today' }));

    expect(await screen.findByRole('button', { name: 'Set daily limit' })).toBeInTheDocument();
    const day = localDayOf(at(18), readLocalTimeZone());
    expect(await listOverridesOfDay(day)).toMatchObject([{ kind: 'ignore-for-today' }]);
  });

  it('offers nothing but a message for a hard limit', async () => {
    await exhaustYoutube('hard');
    expect(await screen.findByText('Hard limit · back at midnight')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ignore for today' })).not.toBeInTheDocument();
  });
});

describe('PopupPage tabs', () => {
  it('lists the limits of the day on the Limits tab', async () => {
    showActiveTab('https://youtube.com/');
    const { database } = renderPopup();
    await addYoutube();
    await addSiteLimit('youtube.com', { allowanceMinutes: 60 });
    await addInterval(database, { hostname: 'youtube.com', startedAt: at(9), endedAt: at(9, 45) });
    await screen.findByText('15:00');

    await userEvent.click(screen.getByRole('tab', { name: 'Limits' }));

    expect(screen.getByText('Current site')).toBeInTheDocument();
    expect(screen.getAllByText('15:00 left')).toHaveLength(1);
  });

  it('shows the total, the comparison with yesterday and the top sites on the Today tab', async () => {
    showActiveTab(undefined);
    const { database } = renderPopup();
    await addMonitoringRule({
      hostnamePattern: 'github.com',
      displayName: 'GitHub',
      enabled: true,
    });
    await addInterval(database, { hostname: 'github.com', startedAt: at(9), endedAt: at(10, 30) });
    await addInterval(database, {
      hostname: 'github.com',
      startedAt: at(9, 0, 14),
      endedAt: at(11, 0, 14),
    });

    expect(await screen.findAllByText('1h 30min')).toHaveLength(2);
    expect(await screen.findByText('25% less than yesterday')).toBeInTheDocument();
    expect(screen.getByText('GitHub')).toBeInTheDocument();
  });
});

describe('PopupPage footer', () => {
  it('opens the full options page', async () => {
    showActiveTab(undefined);
    const openOptionsPage = vi.fn(async () => {});
    fakeBrowser.runtime.openOptionsPage = openOptionsPage as never;
    renderPopup();

    await userEvent.click(await screen.findByRole('button', { name: 'Open panel' }));

    expect(openOptionsPage).toHaveBeenCalledOnce();
  });
});

describe('PopupPage unmonitored site', () => {
  it('adds the current site as a rule', async () => {
    showActiveTab('https://www.Facebook.com/home?private=1');
    renderPopup();
    expect(await screen.findByText(/This site is not being counted/)).toBeInTheDocument();

    await userEvent.click(await screen.findByRole('button', { name: 'Monitor this site' }));

    expect(await listMonitoringRules()).toMatchObject([
      { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true },
    ]);
    expect(await screen.findByRole('button', { name: 'Set daily limit' })).toBeInTheDocument();
  });

  it('does not offer a site already covered by a paused rule', async () => {
    showActiveTab('https://m.facebook.com/');
    await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: false,
    });
    renderPopup();
    expect(await screen.findByText(/This site is not being counted/)).toBeInTheDocument();
    await act(async () => {});
    expect(screen.queryByRole('button', { name: 'Monitor this site' })).not.toBeInTheDocument();
  });
});

describe('PopupPage rule naming', () => {
  async function addCurrentSiteAndListRules() {
    renderPopup();
    await userEvent.click(await screen.findByRole('button', { name: 'Monitor this site' }));
    await screen.findByRole('button', { name: 'Set daily limit' });
    return listMonitoringRules();
  }

  it('names a known site with its dictionary name even when the tab has a title', async () => {
    showActiveTab('https://www.youtube.com/watch?v=1', '(3) Some video - YouTube');
    expect(await addCurrentSiteAndListRules()).toMatchObject([
      { hostnamePattern: 'youtube.com', displayName: 'YouTube' },
    ]);
  });

  it('uses a short clean tab title for an unknown site', async () => {
    showActiveTab('https://some-shop.example/', '  Some Shop - Deals  ');
    expect(await addCurrentSiteAndListRules()).toMatchObject([
      { hostnamePattern: 'some-shop.example', displayName: 'Some Shop - Deals' },
    ]);
  });

  it.each([
    ['empty', '   '],
    ['too long', 'x'.repeat(81)],
    ['URL-looking', 'https://some-shop.example/path?q=1'],
  ])('ignores a %s tab title and uses the generic name', async (_label, title) => {
    showActiveTab('https://some-shop.example/', title);
    expect(await addCurrentSiteAndListRules()).toMatchObject([
      { hostnamePattern: 'some-shop.example', displayName: 'Some Shop' },
    ]);
  });
});
