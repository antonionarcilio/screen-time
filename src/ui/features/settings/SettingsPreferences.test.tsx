import { render, screen } from '@testing-library/react';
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

describe('Settings incognito and passive watching', () => {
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

  it('explains that watching without input beyond the idle threshold stops counting', async () => {
    await renderSettings();
    const note = await screen.findByText(/longer than the idle threshold, time stops counting/);
    expect(note).toHaveTextContent('Raising the idle threshold avoids this');
  });
});

describe('Settings full screen behavior', () => {
  it('counts normally by default, explains the options and the missing permission, and saves the choice', async () => {
    const user = userEvent.setup();
    await renderSettings();
    const field = screen.getByLabelText('Full screen');
    expect(field).toHaveValue('normal');
    expect(screen.getByText(/It needs no extra permission/)).toBeInTheDocument();

    await user.selectOptions(field, 'Never count in full screen');
    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ fullscreenBehavior: 'never-counts' }),
    );

    await user.selectOptions(field, 'Keep counting even when idle');
    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ fullscreenBehavior: 'counts-when-idle' }),
    );
  });

  it('saving it keeps the other settings', async () => {
    const user = userEvent.setup();
    await updateSettings({ theme: 'dark' });
    await renderSettings();

    await user.selectOptions(screen.getByLabelText('Full screen'), 'Never count in full screen');

    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({
        fullscreenBehavior: 'never-counts',
        theme: 'dark',
      }),
    );
  });
});
