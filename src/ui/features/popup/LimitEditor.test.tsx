import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { installEnglishTranslations } from '@/testing/install-translations';
import { sampleSite } from '@/testing/popup-fixtures';
import { NO_POPUP_ACTIONS, type PopupActions } from './popup-actions';
import { LimitEditor } from './LimitEditor';

function renderEditor(site = sampleSite(), overrides: Partial<PopupActions> = {}) {
  installEnglishTranslations();
  const actions = {
    saveAllowance: vi.fn(async () => true),
    removeLimit: vi.fn(async () => true),
    openOptions: vi.fn(async () => true),
    ...overrides,
  };
  const onClose = vi.fn();
  render(
    <LimitEditor site={site} actions={{ ...NO_POPUP_ACTIONS, ...actions }} onClose={onClose} />,
  );
  return { actions, onClose };
}

describe('LimitEditor', () => {
  it('opens with the limit allowance chosen and what would be left', () => {
    renderEditor();
    expect(screen.getByText('60 min')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1h' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Used today 42:18 · 17:42 left with this limit')).toBeInTheDocument();
    expect(screen.getByText('Soft limit · 5 min extra')).toBeInTheDocument();
  });

  it('starts at 30 minutes for a site without a limit and offers no removal', () => {
    renderEditor(sampleSite({ limit: null }));
    expect(screen.getByText('30 min')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove limit' })).not.toBeInTheDocument();
  });

  it('changes the minutes with a chip and with the stepper, updating the summary', async () => {
    renderEditor();
    await userEvent.click(screen.getByRole('button', { name: '2h' }));
    expect(screen.getByText('120 min')).toBeInTheDocument();
    expect(screen.getByText(/1:17:42 left/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Fewer minutes' }));
    expect(screen.getByText('115 min')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2h' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('saves the chosen minutes for the site rule and closes', async () => {
    const { actions, onClose } = renderEditor();
    await userEvent.click(screen.getByRole('button', { name: '30min' }));
    await userEvent.click(screen.getByRole('button', { name: 'More minutes' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(actions.saveAllowance).toHaveBeenCalledExactlyOnceWith('rule-youtube', 35);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('stays open when saving failed', async () => {
    const { onClose } = renderEditor(sampleSite(), { saveAllowance: async () => false });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes without saving on cancel', async () => {
    const { actions, onClose } = renderEditor();
    await userEvent.click(screen.getByRole('button', { name: '15min' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(actions.saveAllowance).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('removes the limit of the site and closes', async () => {
    const { actions, onClose } = renderEditor();
    await userEvent.click(screen.getByRole('button', { name: 'Remove limit' }));

    expect(actions.removeLimit).toHaveBeenCalledExactlyOnceWith('rule-youtube');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('opens the Options page from "More options"', async () => {
    const { actions } = renderEditor();
    await userEvent.click(screen.getByRole('button', { name: 'More options' }));
    expect(actions.openOptions).toHaveBeenCalledOnce();
  });
});
