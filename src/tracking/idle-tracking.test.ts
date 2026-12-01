import { updateSettings } from '@/storage/settings-repository';
import { SECOND, START, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';

const IDLE_BY_DEFAULT = 120;

// Seam 1: simulated idle/lock events and settings in, stored intervals out.
describe('idle and lock handling', () => {
  it('stops counting when the system goes idle and resumes when it is active again', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);
    world.clock.advance(100 * SECOND);
    await world.browser.userActive();
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 10 * SECOND },
      { hostname: 'facebook.com', startedAt: START + 110 * SECOND, endedAt: START + 115 * SECOND },
    ]);
  });

  it('stops counting while the screen is locked and resumes on unlock', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(20 * SECOND);
    await world.browser.lockScreen();
    world.clock.advance(300 * SECOND);
    await world.browser.unlockScreen();
    world.clock.advance(7 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 20 * SECOND },
      { startedAt: START + 320 * SECOND, endedAt: START + 327 * SECOND },
    ]);
  });

  it.each(['idle', 'locked'] as const)(
    'does not count %s time even when the tab is playing audio',
    async (state) => {
      const world = await createTrackingWorld();
      await focusOnTab(world, 'https://youtube.com/watch?v=1', true);

      world.clock.advance(10 * SECOND);
      if (state === 'idle') await world.browser.userInactiveFor(IDLE_BY_DEFAULT);
      else await world.browser.lockScreen();
      world.clock.advance(600 * SECOND);
      await world.browser.focusWindow(null);

      expect(await world.storedIntervals()).toMatchObject([
        { hostname: 'youtube.com', startedAt: START, endedAt: START + 10 * SECOND },
      ]);
    },
  );

  it('counts the tab that is focused when the user returns, not the one from before', async () => {
    const world = await createTrackingWorld();
    const { windowId } = await focusOnTab(world, 'https://facebook.com/');
    const youtubeTab = world.browser.openTab(windowId, 'https://youtube.com/');

    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);
    world.clock.advance(50 * SECOND);
    await world.browser.activateTab(youtubeTab);
    world.clock.advance(50 * SECOND);
    await world.browser.userActive();
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 10 * SECOND },
      { hostname: 'youtube.com', startedAt: START + 110 * SECOND, endedAt: START + 115 * SECOND },
    ]);
  });

  it('keeps not counting across a worker restart while idle', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);
    world.restartWorker();
    world.clock.advance(100 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });
});

describe('idle threshold applied to tracking', () => {
  it('asks the browser for 120 seconds by default', async () => {
    const world = await createTrackingWorld();
    expect(world.browser.idleDetectionInterval()).toBe(120);
  });

  it('asks the browser for the new threshold as soon as it is saved', async () => {
    const world = await createTrackingWorld();

    await updateSettings({ idleThresholdSeconds: 45 });

    await vi.waitFor(() => expect(world.browser.idleDetectionInterval()).toBe(45));
  });

  it('keeps counting a pause shorter than the threshold and drops one longer than it', async () => {
    const world = await createTrackingWorld();
    await updateSettings({ idleThresholdSeconds: 30 });
    await vi.waitFor(() => expect(world.browser.idleDetectionInterval()).toBe(30));
    await focusOnTab(world, 'https://facebook.com/');

    await world.browser.userInactiveFor(29);
    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(30);
    world.clock.advance(100 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('stops counting at once when a lower threshold is below the inactivity already elapsed', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');
    await world.browser.userInactiveFor(40);

    world.clock.advance(10 * SECOND);
    await updateSettings({ idleThresholdSeconds: 20 });
    await vi.waitFor(async () => expect(await world.storedIntervals()).toHaveLength(1));
    world.clock.advance(100 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('rejects a threshold below 15 seconds and keeps the browser on the previous one', async () => {
    const world = await createTrackingWorld();
    await updateSettings({ idleThresholdSeconds: 60 });
    await vi.waitFor(() => expect(world.browser.idleDetectionInterval()).toBe(60));

    await expect(updateSettings({ idleThresholdSeconds: 10 })).rejects.toThrow(
      /Invalid idle threshold: got 10, expected an integer number of seconds from 15 to/,
    );

    expect(world.browser.idleDetectionInterval()).toBe(60);
  });
});
