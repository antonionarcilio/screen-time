import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { loadSettings, updateSettings } from '@/storage/settings-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { PreferencesBoundary } from '@/ui/PreferencesBoundary';
import { SettingsSection } from './SettingsSection';

const SWITCH_NAME = 'Monitor every site, including sites outside my list';

async function renderSettings() {
  installEnglishTranslations();
  render(
    <PreferencesBoundary>
      <SettingsSection />
    </PreferencesBoundary>,
  );
  return screen.findByRole('switch', { name: SWITCH_NAME });
}

// Seam 2: the switch and its warning, over the stored settings.
describe('Settings monitor everything', () => {
  it('is off by default and shows no warning', async () => {
    const toggle = await renderSettings();

    expect(toggle).not.toBeChecked();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect((await loadSettings()).monitoringMode).toBe('allowlist');
  });

  it('turning it on only asks: nothing is saved until the warning is confirmed', async () => {
    const user = userEvent.setup();
    const toggle = await renderSettings();

    await user.click(toggle);

    const warning = await screen.findByRole('group', { name: /Turn on monitoring of every site/ });
    expect(toggle).not.toBeChecked();
    expect((await loadSettings()).monitoringMode).toBe('allowlist');
    expect(warning).toHaveTextContent('the hostname');
    expect(warning).toHaveTextContent('totals per day and per hour');
    expect(warning).toHaveTextContent('not recorded: page addresses, page titles or searches');
    expect(warning).toHaveTextContent(
      'only on this computer, in this browser profile, unencrypted',
    );
    expect(warning).toHaveTextContent('Discover tab');
  });

  it('saves "all" after the confirmation and keeps the other settings', async () => {
    const user = userEvent.setup();
    await updateSettings({ theme: 'dark' });
    const toggle = await renderSettings();

    await user.click(toggle);
    await user.click(
      within(await screen.findByRole('group')).getByRole('button', { name: 'Yes, turn on' }),
    );

    await vi.waitFor(async () =>
      expect(await loadSettings()).toMatchObject({ monitoringMode: 'all', theme: 'dark' }),
    );
    await vi.waitFor(() => expect(toggle).toBeChecked());
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('cancelling the warning leaves the mode off', async () => {
    const user = userEvent.setup();
    const toggle = await renderSettings();

    await user.click(toggle);
    await user.click(
      within(await screen.findByRole('group')).getByRole('button', { name: 'Cancel' }),
    );

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(toggle).not.toBeChecked();
    expect((await loadSettings()).monitoringMode).toBe('allowlist');
  });

  it('turning it off switches back at once, without a warning', async () => {
    const user = userEvent.setup();
    await updateSettings({ monitoringMode: 'all' });
    const toggle = await renderSettings();
    await vi.waitFor(() => expect(toggle).toBeChecked());

    await user.click(toggle);

    await vi.waitFor(async () => expect((await loadSettings()).monitoringMode).toBe('allowlist'));
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});
