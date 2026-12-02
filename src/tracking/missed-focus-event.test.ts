import { expect, vi } from 'vitest';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { SECOND, START, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';

// Seam 1. The user's report: in a real Chrome the window of a monitored site had the focus (the
// browser said so) yet nothing counted for minutes. The focus event for that window never reached
// the worker, and without it the tracker kept believing nothing had focus. The heartbeat now
// re-reads who has focus, so a missed focus event costs at most one heartbeat period.
describe('a focus event that never reached the worker', () => {
  it('starts counting at the next heartbeat when the window got focus without an event', async () => {
    const world = await createTrackingWorld();
    const windowId = world.browser.openWindow();
    const tabId = world.browser.openTab(windowId, 'https://youtube.com/watch?v=1');
    await world.browser.activateTab(tabId);
    await world.browser.focusWindow(windowId, { silent: true });

    world.clock.advance(30 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(20 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'youtube.com', startedAt: START + 30 * SECOND, endedAt: START + 50 * SECOND },
    ]);
  });

  it('stops counting at the next heartbeat when the focus left without an event', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://youtube.com/watch?v=1');

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null, { silent: true });
    world.clock.advance(20 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(300 * SECOND);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'youtube.com', startedAt: START, endedAt: START + 50 * SECOND },
    ]);
  });

  it('keeps one interval when the heartbeat finds the focus unchanged', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://youtube.com/watch?v=1');

    world.clock.advance(60 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(60 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'youtube.com', startedAt: START, endedAt: START + 130 * SECOND },
    ]);
  });

  // Chrome on Linux reports "no window" when focus moves between windows and may then not report
  // the window that received it: a second read shortly after the loss picks it up.
  it('picks the focus back up shortly after a "no window" event that was not followed by one', async () => {
    const world = await createTrackingWorld();
    const { windowId } = await focusOnTab(world, 'https://youtube.com/watch?v=1');

    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);
    await world.browser.focusWindow(windowId, { silent: true });

    await vi.waitFor(async () => expect((await loadTrackingState()).openInterval).not.toBeNull(), {
      timeout: 4_000,
    });
  });
});
