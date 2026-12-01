import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { loadSettings, updateSettings } from '@/storage/settings-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { PreferencesBoundary } from '@/ui/PreferencesBoundary';
import { SettingsSection } from './SettingsSection';

async function renderSettings() {
  installEnglishTranslations();
  render(
    <PreferencesBoundary>
      <SettingsSection />
    </PreferencesBoundary>,
  );
  await screen.findByLabelText('Language');
}

describe('Settings language', () => {
  it('defaults to following the browser and saves a chosen language', async () => {
    const user = userEvent.setup();
    await renderSettings();
    expect(screen.getByLabelText('Language')).toHaveValue('browser');

    await user.selectOptions(screen.getByLabelText('Language'), 'Português (Brasil)');

    expect(await loadSettings()).toMatchObject({ language: 'pt_BR' });
  });

  it('switches the whole page to the chosen language right away', async () => {
    const user = userEvent.setup();
    await renderSettings();

    await user.selectOptions(screen.getByLabelText('Language'), 'Português (Brasil)');

    expect(await screen.findByLabelText('Idioma')).toHaveValue('pt_BR');
    expect(screen.getByText('Limite de inatividade (segundos)')).toBeInTheDocument();
    expect(screen.queryByText('Idle threshold (seconds)')).not.toBeInTheDocument();
  });

  it('opens in the saved language', async () => {
    await updateSettings({ language: 'pt_BR' });
    installEnglishTranslations();
    render(
      <PreferencesBoundary>
        <SettingsSection />
      </PreferencesBoundary>,
    );
    expect(await screen.findByLabelText('Idioma')).toHaveValue('pt_BR');
  });
});

describe('Settings theme', () => {
  it('defaults to the system, then saves and applies dark and light', async () => {
    const user = userEvent.setup();
    await renderSettings();
    expect(screen.getByLabelText('Theme')).toHaveValue('system');

    await user.selectOptions(screen.getByLabelText('Theme'), 'Dark');
    await vi.waitFor(() => expect(document.documentElement).toHaveClass('dark'));
    expect(await loadSettings()).toMatchObject({ theme: 'dark' });

    await user.selectOptions(screen.getByLabelText('Theme'), 'Light');
    await vi.waitFor(() => expect(document.documentElement).not.toHaveClass('dark'));
    expect(await loadSettings()).toMatchObject({ theme: 'light' });
  });
});

describe('Settings incognito, monitoring mode and passive watching', () => {
  it('is off by default and saves the toggle, explaining the browser permission', async () => {
    const user = userEvent.setup();
    await renderSettings();
    const toggle = screen.getByRole('switch', { name: 'Track incognito windows' });
    expect(toggle).not.toBeChecked();
    expect(screen.getByText(/Allow in Incognito/)).toBeInTheDocument();

    await user.click(toggle);
    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ trackIncognito: true }),
    );
    expect(toggle).toBeChecked();

    await user.click(toggle);
    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ trackIncognito: false }),
    );
  });

  it('offers only the allowlist mode: "all" is listed but cannot be selected', async () => {
    await renderSettings();
    const mode = screen.getByLabelText('Monitoring mode');
    expect(mode).toHaveValue('allowlist');
    expect(within(mode).getByRole('option', { name: 'Only my monitored sites' })).toBeEnabled();
    expect(within(mode).getByRole('option', { name: 'Everything (coming soon)' })).toBeDisabled();
  });

  it('explains that watching without input beyond the idle threshold stops counting', async () => {
    await renderSettings();
    const note = await screen.findByText(/longer than the idle threshold, time stops counting/);
    expect(note).toHaveTextContent('Raising the idle threshold avoids this');
  });
});

describe('Settings full screen as activity', () => {
  it('is off by default, explains the rule and the missing permission, and saves the toggle', async () => {
    const user = userEvent.setup();
    await renderSettings();
    const toggle = screen.getByRole('switch', { name: 'Count full screen as activity' });
    expect(toggle).not.toBeChecked();
    expect(screen.getByText(/It needs no extra permission/)).toBeInTheDocument();

    await user.click(toggle);
    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ countFullscreenAsActivity: true }),
    );
    expect(toggle).toBeChecked();

    await user.click(toggle);
    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ countFullscreenAsActivity: false }),
    );
  });

  it('saving it keeps the other settings', async () => {
    const user = userEvent.setup();
    await updateSettings({ theme: 'dark' });
    await renderSettings();

    await user.click(screen.getByRole('switch', { name: 'Count full screen as activity' }));

    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({
        countFullscreenAsActivity: true,
        theme: 'dark',
      }),
    );
  });
});
