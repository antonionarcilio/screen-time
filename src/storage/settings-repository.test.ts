import { fakeBrowser } from 'wxt/testing/fake-browser';
import { loadSettings, updateSettings } from './settings-repository';

const DEFAULT_SETTINGS = {
  idleThresholdSeconds: 120,
  language: 'browser',
  theme: 'system',
  trackIncognito: false,
  monitoringMode: 'allowlist',
  fullscreenBehavior: 'normal',
  observedRetentionDays: 90,
};

describe('settings repository', () => {
  it('defaults every setting when nothing was saved', async () => {
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('persists a valid threshold, accepting the 15 second minimum', async () => {
    await updateSettings({ idleThresholdSeconds: 15 });
    expect(await loadSettings()).toEqual({ ...DEFAULT_SETTINGS, idleThresholdSeconds: 15 });
  });

  it.each([14, 0, -5, 1.5, 86_401, '30', null, Number.NaN])(
    'rejects the threshold %j naming the value and the expected range',
    async (value) => {
      await expect(updateSettings({ idleThresholdSeconds: value })).rejects.toThrow(
        /Invalid idle threshold: got .*, expected an integer number of seconds from 15 to 86400/,
      );
      expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
    },
  );

  it('rejects settings that do not exist instead of storing them silently', async () => {
    await expect(updateSettings({ fontSize: 'large' })).rejects.toThrow(/fontSize/);
  });

  it('persists language, theme and incognito tracking and keeps the other settings', async () => {
    await updateSettings({ idleThresholdSeconds: 45 });
    await updateSettings({ language: 'pt_BR', theme: 'dark', trackIncognito: true });
    expect(await loadSettings()).toEqual({
      idleThresholdSeconds: 45,
      language: 'pt_BR',
      theme: 'dark',
      trackIncognito: true,
      monitoringMode: 'allowlist',
      fullscreenBehavior: 'normal',
      observedRetentionDays: 90,
    });
  });

  it('persists the full screen behavior and a later one-field change does not reset it', async () => {
    await updateSettings({ fullscreenBehavior: 'never-counts' });
    await updateSettings({ theme: 'dark' });
    expect(await loadSettings()).toMatchObject({
      fullscreenBehavior: 'never-counts',
      theme: 'dark',
    });
  });

  // Profiles and backups written before the three-valued setting carry the old boolean.
  it.each([
    [true, 'counts-when-idle'],
    [false, 'normal'],
  ])('reads the old full screen boolean %s as "%s"', async (legacy, expected) => {
    await fakeBrowser.storage.local.set({
      settings: { countFullscreenAsActivity: legacy, theme: 'dark' },
    });
    expect(await loadSettings()).toMatchObject({ fullscreenBehavior: expected, theme: 'dark' });
    await updateSettings({ language: 'en' });
    const stored = (await fakeBrowser.storage.local.get('settings')).settings;
    expect(stored).not.toHaveProperty('countFullscreenAsActivity');
    expect(stored).toMatchObject({ fullscreenBehavior: expected });
  });

  it.each([
    [{ language: 'fr' }, /Invalid language: got "fr", expected one of browser, pt_BR, en/],
    [{ theme: 'sepia' }, /Invalid theme: got "sepia", expected one of system, light, dark/],
    [
      { fullscreenBehavior: 'sometimes' },
      /Invalid full screen behavior: got "sometimes", expected one of "normal", "counts-when-idle", "never-counts"/,
    ],
    [{ trackIncognito: 'yes' }, /Invalid incognito tracking: got "yes", expected true or false/],
  ])('rejects %j naming the value and the expected shape', async (change, message) => {
    await expect(updateSettings(change)).rejects.toThrow(message);
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it.each(['everything', 'ALL', 1])(
    'rejects the monitoring mode %j, naming the value and the expected shape',
    async (mode) => {
      await expect(updateSettings({ monitoringMode: mode })).rejects.toThrow(
        /Invalid monitoring mode: got .*, expected one of "allowlist", "all"/,
      );
      expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
    },
  );

  it('accepts "all" and a later change of another setting keeps it', async () => {
    await updateSettings({ monitoringMode: 'all' });
    await updateSettings({ theme: 'dark' });
    expect(await loadSettings()).toMatchObject({ monitoringMode: 'all', theme: 'dark' });
  });

  it('accepts the allowlist monitoring mode', async () => {
    await updateSettings({ monitoringMode: 'allowlist' });
    expect((await loadSettings()).monitoringMode).toBe('allowlist');
  });

  it('defaults the observed retention to 90 days and keeps it through other changes', async () => {
    expect((await loadSettings()).observedRetentionDays).toBe(90);
    await updateSettings({ observedRetentionDays: 7 });
    await updateSettings({ theme: 'dark' });
    expect(await loadSettings()).toMatchObject({ observedRetentionDays: 7, theme: 'dark' });
  });

  it.each([0, -3, 1.5, '30', null, Number.NaN])(
    'rejects the observed retention %j naming the value and the expected shape',
    async (value) => {
      await expect(updateSettings({ observedRetentionDays: value })).rejects.toThrow(
        /Invalid observed data retention: got .*, expected a positive whole number of days/,
      );
      expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
    },
  );
});
