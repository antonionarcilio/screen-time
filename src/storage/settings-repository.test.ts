import { loadSettings, updateSettings } from './settings-repository';

describe('settings repository', () => {
  it('defaults the idle threshold to 120 seconds when nothing was saved', async () => {
    expect(await loadSettings()).toEqual({ idleThresholdSeconds: 120 });
  });

  it('persists a valid threshold, accepting the 15 second minimum', async () => {
    await updateSettings({ idleThresholdSeconds: 15 });
    expect(await loadSettings()).toEqual({ idleThresholdSeconds: 15 });
  });

  it.each([14, 0, -5, 1.5, 86_401, '30', null, Number.NaN])(
    'rejects the threshold %j naming the value and the expected range',
    async (value) => {
      await expect(updateSettings({ idleThresholdSeconds: value })).rejects.toThrow(
        /Invalid idle threshold: got .*, expected an integer number of seconds from 15 to 86400/,
      );
      expect(await loadSettings()).toEqual({ idleThresholdSeconds: 120 });
    },
  );

  it('rejects settings that do not exist yet instead of storing them silently', async () => {
    await expect(updateSettings({ theme: 'dark' })).rejects.toThrow(/theme/);
  });
});
