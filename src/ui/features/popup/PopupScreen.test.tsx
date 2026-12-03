import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { installEnglishTranslations } from '@/testing/install-translations';
import { sampleOverview, sampleSite, sampleSnapshot } from '@/testing/popup-fixtures';
import { NO_POPUP_ACTIONS } from './popup-actions';
import { PopupScreen, type PopupTab } from './PopupScreen';
import type { PopupSnapshot } from '@/ui/hooks/use-popup-snapshot';

function Harness({
  snapshot,
  openOptions,
}: {
  snapshot: PopupSnapshot;
  openOptions: () => Promise<boolean>;
}) {
  const [tab, setTab] = useState<PopupTab>('today');
  const [editing, setEditing] = useState(false);
  return (
    <PopupScreen
      snapshot={snapshot}
      tab={tab}
      onTabChange={setTab}
      editing={editing}
      onEditingChange={setEditing}
      actions={{ ...NO_POPUP_ACTIONS, openOptions }}
      failure={null}
    />
  );
}

function renderScreen(snapshot = sampleSnapshot()) {
  installEnglishTranslations();
  const openOptions = vi.fn(async () => true);
  render(<Harness snapshot={snapshot} openOptions={openOptions} />);
  return { openOptions };
}

describe('PopupScreen Today tab', () => {
  it('shows the total with the comparison, the hourly chart and the top sites', () => {
    renderScreen();
    expect(screen.getByText('3h 12min')).toBeInTheDocument();
    expect(screen.getByText('6% less than yesterday')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Time per hour today' })).toBeInTheDocument();
    expect(screen.getByText('github.com')).toBeInTheDocument();
    expect(screen.getByText('1h 5min')).toBeInTheDocument();
  });

  it('says nothing about yesterday when there is nothing to compare', () => {
    renderScreen(
      sampleSnapshot({
        overview: sampleOverview({ comparison: { direction: 'unavailable', percent: 0 } }),
      }),
    );
    expect(screen.queryByText(/yesterday/)).not.toBeInTheDocument();
  });

  it('explains an empty day', () => {
    renderScreen(
      sampleSnapshot({ overview: sampleOverview({ totalMilliseconds: 0, topSites: [] }) }),
    );
    expect(screen.getByText(/Nothing recorded yet today/)).toBeInTheDocument();
  });

  it('drops the chart while the limit is being edited', async () => {
    renderScreen();
    await userEvent.click(screen.getByRole('button', { name: 'Edit limit' }));
    expect(screen.queryByRole('img', { name: 'Time per hour today' })).not.toBeInTheDocument();
    expect(screen.getByText('github.com')).toBeInTheDocument();
  });
});

describe('PopupScreen Limits tab', () => {
  it('lists every limit of the day with what is left, marking the current site', async () => {
    renderScreen();
    await userEvent.click(screen.getByRole('tab', { name: 'Limits' }));

    const list = screen.getByRole('list', { name: 'Limits' });
    const entries = within(list).getAllByRole('listitem');
    expect(entries).toHaveLength(3);
    expect(within(entries[0]!).getByText('Current site')).toBeInTheDocument();
    expect(within(entries[0]!).getByText('17:42 left')).toBeInTheDocument();
    expect(within(entries[1]!).getByText('Category limit · 2h')).toBeInTheDocument();
    expect(within(entries[2]!).getByText('Site limit · 30min')).toBeInTheDocument();
    expect(within(entries[2]!).getByText('02:06 left')).toBeInTheDocument();
  });

  it('guides the user when there is no limit', async () => {
    renderScreen(sampleSnapshot({ limitsOfTheDay: [] }));
    await userEvent.click(screen.getByRole('tab', { name: 'Limits' }));
    expect(screen.getByText(/No limits yet/)).toBeInTheDocument();
  });
});

describe('PopupScreen shell', () => {
  it('shows the status and opens the Options page from the footer and the settings icon', async () => {
    const { openOptions } = renderScreen();
    expect(screen.getByText('Monitoring')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Open panel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Open settings' }));

    expect(openOptions).toHaveBeenCalledTimes(2);
  });

  it('keeps the tabs and the footer when the tab cannot be monitored', () => {
    renderScreen(sampleSnapshot({ site: null }));
    expect(screen.queryByText('Remaining today')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open panel' })).toBeInTheDocument();
  });

  it('shows the message of a failed action', () => {
    installEnglishTranslations();
    render(
      <PopupScreen
        snapshot={sampleSnapshot({ site: sampleSite() })}
        tab="today"
        onTabChange={() => {}}
        editing={false}
        onEditingChange={() => {}}
        actions={NO_POPUP_ACTIONS}
        failure="Could not complete the action: boom"
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
  });
});
