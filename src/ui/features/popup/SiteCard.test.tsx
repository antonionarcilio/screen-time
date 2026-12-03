import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { installEnglishTranslations } from '@/testing/install-translations';
import { sampleLimit, sampleSite } from '@/testing/popup-fixtures';
import { NO_POPUP_ACTIONS, type PopupActions } from './popup-actions';
import { SiteCard } from './SiteCard';

const MINUTE = 60_000;

function renderCard(site = sampleSite(), overrides: Partial<PopupActions> = {}, editing = false) {
  installEnglishTranslations();
  const actions = { ...NO_POPUP_ACTIONS, ...overrides };
  const onEditingChange = vi.fn();
  render(
    <SiteCard
      site={site}
      rules={[]}
      actions={actions}
      editing={editing}
      onEditingChange={onEditingChange}
    />,
  );
  return { onEditingChange };
}

const exhausted = (overrides = {}) =>
  sampleSite({
    limit: sampleLimit({ state: 'exhausted', usedMilliseconds: 60 * MINUTE, ...overrides }),
    usedTodayMilliseconds: 60 * MINUTE,
  });

describe('SiteCard with a limit within its allowance', () => {
  it('shows the site, what is left, the figures and the scope', () => {
    renderCard();
    expect(screen.getByText('youtube.com')).toBeInTheDocument();
    expect(screen.getByText('Entertainment')).toBeInTheDocument();
    expect(screen.getByText('Monitored')).toBeInTheDocument();
    expect(screen.getByText('Remaining today')).toBeInTheDocument();
    expect(screen.getByText('17:42')).toBeInTheDocument();
    expect(screen.getByText('42:18')).toBeInTheDocument();
    expect(screen.getByText('12:40')).toBeInTheDocument();
    expect(screen.getByText('Site limit · 1h · Soft')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '70');
  });

  it('asks to edit through the link', async () => {
    const { onEditingChange } = renderCard();
    await userEvent.click(screen.getByRole('button', { name: 'Edit limit' }));
    expect(onEditingChange).toHaveBeenCalledWith(true);
  });

  it('opens the Options page instead of the editor for a category limit', async () => {
    const openOptions = vi.fn(async () => true);
    const { onEditingChange } = renderCard(
      sampleSite({ limit: sampleLimit({ kind: 'category' }) }),
      { openOptions },
    );
    expect(screen.getByText('Category limit · 1h · Soft')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit limit' }));
    expect(openOptions).toHaveBeenCalledOnce();
    expect(onEditingChange).not.toHaveBeenCalled();
  });
});

describe('SiteCard near the limit', () => {
  it('flags the limit as near', () => {
    renderCard(
      sampleSite({ limit: sampleLimit({ state: 'near', usedMilliseconds: 56 * MINUTE }) }),
    );
    expect(screen.getByText('Near the limit')).toBeInTheDocument();
    expect(screen.queryByText('Monitored')).not.toBeInTheDocument();
  });
});

describe('SiteCard without a limit', () => {
  it('shows the time on the site and offers to set a limit', async () => {
    const { onEditingChange } = renderCard(sampleSite({ limit: null }));
    expect(screen.getByText('Today on this site')).toBeInTheDocument();
    expect(screen.getByText('42min')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Set daily limit' }));
    expect(onEditingChange).toHaveBeenCalledWith(true);
  });
});

describe('SiteCard of an unmonitored site', () => {
  it('explains and offers to monitor it', () => {
    installEnglishTranslations();
    render(
      <SiteCard
        site={sampleSite({
          hostname: 'news.ycombinator.com',
          status: 'unmonitored',
          ruleId: null,
          limit: null,
          category: null,
        })}
        rules={[]}
        actions={NO_POPUP_ACTIONS}
        editing={false}
        onEditingChange={vi.fn()}
      />,
    );
    expect(screen.getByText('Not monitored')).toBeInTheDocument();
    expect(screen.getByText(/This site is not being counted/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Monitor this site' })).toBeInTheDocument();
  });
});

describe('SiteCard with an exhausted soft limit', () => {
  it('offers the limit extra minutes and ignoring the limit, as Overrides', async () => {
    const grantExtraMinutes = vi.fn(async () => true);
    const ignoreForToday = vi.fn(async () => true);
    renderCard(exhausted({ limitId: 'limit-7', extraMinutes: 10 }), {
      grantExtraMinutes,
      ignoreForToday,
    });
    expect(screen.getByText('Limit reached')).toBeInTheDocument();
    expect(screen.getByText('00:00')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'More 10 min' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ignore for today' }));

    expect(grantExtraMinutes).toHaveBeenCalledExactlyOnceWith('limit-7');
    expect(ignoreForToday).toHaveBeenCalledExactlyOnceWith('limit-7');
  });

  it('has no edit link', () => {
    renderCard(exhausted());
    expect(screen.queryByRole('button', { name: 'Edit limit' })).not.toBeInTheDocument();
  });
});

describe('SiteCard with an exhausted hard limit', () => {
  it('shows a message only, with no way through', () => {
    renderCard(exhausted({ mode: 'hard' }));
    expect(screen.getByText('Limit reached')).toBeInTheDocument();
    expect(screen.getByText('Hard limit · back at midnight')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^More \d+ min$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ignore for today' })).not.toBeInTheDocument();
  });
});

describe('SiteCard while editing', () => {
  it('replaces the figures with the editor', () => {
    renderCard(sampleSite(), {}, true);
    expect(screen.getByText('Daily limit for this site')).toBeInTheDocument();
    expect(screen.queryByText('Remaining today')).not.toBeInTheDocument();
  });
});
