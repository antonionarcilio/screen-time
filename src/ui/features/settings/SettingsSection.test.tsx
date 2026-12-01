import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loadSettings, updateSettings } from '@/storage/settings-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { SettingsSection } from './SettingsSection';

async function renderSection() {
  installEnglishTranslations();
  render(<SettingsSection />);
  return screen.findByLabelText('Idle threshold (seconds)');
}

async function typeThreshold(user: ReturnType<typeof userEvent.setup>, value: string) {
  const field = await renderSection();
  await user.clear(field);
  if (value !== '') await user.type(field, value);
  await user.click(screen.getByRole('button', { name: 'Save' }));
}

describe('SettingsSection idle threshold', () => {
  it('shows the default of 120 seconds when nothing was saved', async () => {
    expect(await renderSection()).toHaveValue('120');
  });

  it('shows the value that was already saved', async () => {
    await updateSettings({ idleThresholdSeconds: 300 });
    expect(await renderSection()).toHaveValue('300');
  });

  it('saves a valid threshold and confirms it', async () => {
    const user = userEvent.setup();
    await typeThreshold(user, '45');

    expect(await screen.findByRole('status')).toHaveTextContent('Settings saved.');
    expect(await loadSettings()).toMatchObject({ idleThresholdSeconds: 45 });
  });

  it.each(['10', '14', '', 'abc', '1.5'])(
    'rejects %j with a message naming the value and the range, saving nothing',
    async (typed) => {
      const user = userEvent.setup();
      await typeThreshold(user, typed);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(`"${typed}" is not a valid idle threshold`);
      expect(alert).toHaveTextContent('from 15 to 86400');
      expect(await loadSettings()).toMatchObject({ idleThresholdSeconds: 120 });
    },
  );
});
