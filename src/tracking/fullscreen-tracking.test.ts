import { expect, vi } from 'vitest';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { updateSettings } from '@/storage/settings-repository';
import {
  SECOND,
  START,
  createTrackingWorld,
  focusOnTab,
  type TrackingWorld,
} from '@/testing/tracking-world';

const IDLE_BY_DEFAULT = 120;

type FullscreenBehavior = 'normal' | 'counts-when-idle' | 'never-counts';

// The setting reaches the worker through storage events, so give it a moment before the first focus.
async function setFullscreenBehavior(behavior: FullscreenBehavior) {
  await updateSettings({ fullscreenBehavior: behavior });
  await new Promise((resolve) => setTimeout(resolve, 50));
}

async function createWorldWithBehavior(behavior: FullscreenBehavior): Promise<TrackingWorld> {
  await setFullscreenBehavior(behavior);
  return createTrackingWorld();
}

const createWorldWithOption = (enabled: boolean) =>
  createWorldWithBehavior(enabled ? 'counts-when-idle' : 'normal');

// Seam 1: simulated window state, idle and lock events and the setting in, stored intervals out.
describe('full screen counts as activity', () => {
  it.each([false, true])(
    'keeps counting an idle full-screen window (audible: %s)',
    async (audible) => {
      const world = await createWorldWithOption(true);
      const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1', audible);
      await world.browser.setWindowFullscreen(windowId, true);

      world.clock.advance(10 * SECOND);
      await world.browser.userInactiveFor(IDLE_BY_DEFAULT);
      world.clock.advance(600 * SECOND);
      await world.browser.focusWindow(null);

      expect(await world.storedIntervals()).toMatchObject([
        { hostname: 'youtube.com', startedAt: START, endedAt: START + 610 * SECOND },
      ]);
    },
  );

  it('never counts a locked screen, even in full screen', async () => {
    const world = await createWorldWithOption(true);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1', true);
    await world.browser.setWindowFullscreen(windowId, true);

    world.clock.advance(10 * SECOND);
    await world.browser.lockScreen();
    world.clock.advance(600 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('counts again after unlocking while still idle in full screen', async () => {
    const world = await createWorldWithOption(true);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');
    await world.browser.setWindowFullscreen(windowId, true);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);

    world.clock.advance(10 * SECOND);
    await world.browser.lockScreen();
    world.clock.advance(100 * SECOND);
    await world.browser.unlockScreen();
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
      { startedAt: START + 110 * SECOND, endedAt: START + 115 * SECOND },
    ]);
  });

  it('starts counting when the window enters full screen while idle', async () => {
    const world = await createWorldWithOption(true);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);

    world.clock.advance(50 * SECOND);
    await world.browser.setWindowFullscreen(windowId, true);
    world.clock.advance(20 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START + 50 * SECOND, endedAt: START + 70 * SECOND },
    ]);
  });

  it('stops counting when the window leaves full screen while idle', async () => {
    const world = await createWorldWithOption(true);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');
    await world.browser.setWindowFullscreen(windowId, true);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);

    world.clock.advance(30 * SECOND);
    await world.browser.setWindowFullscreen(windowId, false);
    world.clock.advance(500 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 30 * SECOND },
    ]);
  });

  it('does not count when another window, not in full screen, has the focus', async () => {
    const world = await createWorldWithOption(true);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');
    await world.browser.setWindowFullscreen(windowId, true);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);

    world.clock.advance(10 * SECOND);
    await focusOnTab(world, 'https://youtube.com/watch?v=2');
    world.clock.advance(500 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('behaves exactly as before when the option is off', async () => {
    const world = await createWorldWithOption(false);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1', true);
    await world.browser.setWindowFullscreen(windowId, true);

    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);
    world.clock.advance(600 * SECOND);
    await world.browser.setWindowFullscreen(windowId, false);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('does not count a window that is not in full screen, with the option on', async () => {
    const world = await createWorldWithOption(true);
    await focusOnTab(world, 'https://youtube.com/watch?v=1', true);

    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);
    world.clock.advance(600 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('notices a full-screen change whose event never arrived at the next heartbeat', async () => {
    const world = await createWorldWithOption(true);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);

    world.clock.advance(40 * SECOND);
    await world.browser.setWindowFullscreen(windowId, true, { silent: true });
    world.clock.advance(20 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(30 * SECOND);
    await world.browser.setWindowFullscreen(windowId, false, { silent: true });
    world.clock.advance(20 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(300 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START + 60 * SECOND, endedAt: START + 110 * SECOND },
    ]);
  });

  it('starts and stops counting when the option is switched while idle in full screen', async () => {
    const world = await createWorldWithOption(false);
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');
    await world.browser.setWindowFullscreen(windowId, true);
    await world.browser.userInactiveFor(IDLE_BY_DEFAULT);

    world.clock.advance(50 * SECOND);
    await updateSettings({ fullscreenBehavior: 'counts-when-idle' });
    await vi.waitFor(async () => expect((await loadTrackingState()).openInterval).not.toBeNull());
    world.clock.advance(20 * SECOND);
    await updateSettings({ fullscreenBehavior: 'normal' });
    await vi.waitFor(async () => expect((await loadTrackingState()).openInterval).toBeNull());

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START + 50 * SECOND, endedAt: START + 70 * SECOND },
    ]);
  });
});

// The user's report: watching YouTube in full screen with the mouse moving kept counting and they
// wanted full screen to be left out altogether. "Never counts" ignores a full-screen window even
// when the user is active, and counting resumes when it leaves full screen.
describe('full screen never counts', () => {
  it('stops counting in full screen while the user is active, and resumes after leaving it', async () => {
    const world = await createWorldWithBehavior('never-counts');
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1', true);

    world.clock.advance(10 * SECOND);
    await world.browser.setWindowFullscreen(windowId, true);
    world.clock.advance(600 * SECOND);
    await world.browser.setWindowFullscreen(windowId, false);
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
      { startedAt: START + 610 * SECOND, endedAt: START + 615 * SECOND },
    ]);
  });

  it('notices a full-screen change whose event never arrived at the next heartbeat', async () => {
    const world = await createWorldWithBehavior('never-counts');
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');

    world.clock.advance(40 * SECOND);
    await world.browser.setWindowFullscreen(windowId, true, { silent: true });
    world.clock.advance(20 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(300 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 60 * SECOND },
    ]);
  });

  it('stops and resumes counting when the option is switched while in full screen', async () => {
    const world = await createWorldWithBehavior('normal');
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');
    await world.browser.setWindowFullscreen(windowId, true);

    world.clock.advance(50 * SECOND);
    await updateSettings({ fullscreenBehavior: 'never-counts' });
    await vi.waitFor(async () => expect((await loadTrackingState()).openInterval).toBeNull());
    world.clock.advance(20 * SECOND);
    await updateSettings({ fullscreenBehavior: 'normal' });
    await vi.waitFor(async () => expect((await loadTrackingState()).openInterval).not.toBeNull());
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 50 * SECOND },
      { startedAt: START + 70 * SECOND, endedAt: START + 75 * SECOND },
    ]);
  });

  it('keeps counting normally outside full screen', async () => {
    const world = await createWorldWithBehavior('never-counts');
    await focusOnTab(world, 'https://youtube.com/watch?v=1');

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 30 * SECOND },
    ]);
  });
});
