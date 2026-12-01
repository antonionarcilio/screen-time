import { expect, vi } from 'vitest';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { updateSettings } from '@/storage/settings-repository';
import { SECOND, START, createTrackingWorld, type TrackingWorld } from '@/testing/tracking-world';

async function focusOnIncognitoTab(world: TrackingWorld, url: string) {
  const windowId = world.browser.openWindow({ incognito: true });
  const tabId = world.browser.openTab(windowId, url);
  await world.browser.activateTab(tabId);
  await world.browser.focusWindow(windowId);
}

// With nothing focused there is nothing to observe, so give the worker a moment to drop its cache.
async function setIncognitoTrackingBeforeFocus(enabled: boolean) {
  await updateSettings({ trackIncognito: enabled });
  await new Promise((resolve) => setTimeout(resolve, 50));
}

// Setting changes reach the worker through storage events, so the re-read of the focused tab is
// asynchronous: wait until the in-progress interval reflects the new value before moving the clock.
async function setIncognitoTrackingWhileFocused(enabled: boolean) {
  await updateSettings({ trackIncognito: enabled });
  await vi.waitFor(async () => {
    const { openInterval } = await loadTrackingState();
    expect(openInterval !== null).toBe(enabled);
  });
}

// Seam 1: simulated incognito windows and the incognito setting in, stored intervals out.
describe('incognito tracking setting', () => {
  it('ignores incognito windows by default', async () => {
    const world = await createTrackingWorld();
    await focusOnIncognitoTab(world, 'https://facebook.com/');

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toEqual([]);
  });

  it('tracks an incognito window that gets focus after the setting was turned on', async () => {
    const world = await createTrackingWorld();
    await setIncognitoTrackingBeforeFocus(true);
    await focusOnIncognitoTab(world, 'https://facebook.com/');

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 30 * SECOND },
    ]);
  });

  it('starts counting the focused incognito tab when the setting is turned on', async () => {
    const world = await createTrackingWorld();
    await focusOnIncognitoTab(world, 'https://facebook.com/');
    world.clock.advance(10 * SECOND);

    await setIncognitoTrackingWhileFocused(true);
    world.clock.advance(20 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START + 10 * SECOND, endedAt: START + 30 * SECOND },
    ]);
  });

  it('stops counting the focused incognito tab when the setting is turned off', async () => {
    const world = await createTrackingWorld();
    await setIncognitoTrackingBeforeFocus(true);
    await focusOnIncognitoTab(world, 'https://facebook.com/');
    world.clock.advance(10 * SECOND);

    await setIncognitoTrackingWhileFocused(false);
    await vi.waitFor(async () => expect(await world.storedIntervals()).toHaveLength(1));
    world.clock.advance(100 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('still records only monitored hostnames in incognito windows', async () => {
    const world = await createTrackingWorld();
    await setIncognitoTrackingBeforeFocus(true);
    await focusOnIncognitoTab(world, 'https://example.org/');

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toEqual([]);
  });
});
