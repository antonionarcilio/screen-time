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

function showActiveTab(url: string | undefined) {
  fakeBrowser.tabs.query = (async () => (url === undefined ? [] : [{ id: 1, url }])) as never;
}

function renderPopup() {
  installEnglishTranslations();
  const database = createMemoryScreenTimeDatabase();
  const clock = createFakeClock(at(18));
  render(<PopupPage database={database} readNow={clock.now} />);
  return { database };
}

describe('PopupPage with data', () => {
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
      openInterval: { hostname: 'youtube.com', startedAt: at(17, 30) },
    });

    expect(await screen.findByText('2h 30min')).toBeInTheDocument();
    expect(screen.getByText('Facebook')).toBeInTheDocument();
    expect(screen.getByText('1h 30min · 60%')).toBeInTheDocument();
    expect(screen.getByText('youtube.com')).toBeInTheDocument();
    expect(screen.getByText('1h · 40%')).toBeInTheDocument();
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
      { hostnamePattern: 'facebook.com', displayName: 'facebook.com', enabled: true },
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
