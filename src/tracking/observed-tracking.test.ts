import { expect, vi } from 'vitest';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { updateSettings } from '@/storage/settings-repository';
import { SECOND, START, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';

const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

async function createObservingWorld(timeZone = 'UTC') {
  const world = await createTrackingWorld(['facebook.com', 'youtube.com'], { timeZone });
  await world.setMonitoringMode('all');
  return world;
}

async function totalObserved(world: Awaited<ReturnType<typeof createObservingWorld>>) {
  const buckets = await world.storedObservedBuckets();
  return buckets.reduce((sum, bucket) => sum + bucket.milliseconds, 0);
}

// Seam 1: simulated browser events and the monitoring mode in, stored buckets and intervals out.
describe('observing sites outside the list', () => {
  it('stores an unlisted site only as bucket totals while the mode is on', async () => {
    const world = await createObservingWorld();
    await focusOnTab(world, 'https://www.Reddit.com/r/all?q=secret');

    world.clock.advance(90 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedObservedBuckets()).toEqual([
      { day: '2023-11-14', hour: 22, hostname: 'reddit.com', milliseconds: 90 * SECOND },
    ]);
    expect(await world.storedIntervals()).toEqual([]);
  });

  it('stores nothing about an unlisted site while the mode is off', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(90 * SECOND);

    expect(await loadTrackingState()).toMatchObject({
      focusedTab: { monitoredHostname: null, observedHostname: null },
      openInterval: null,
      openObservedSession: null,
    });
    await world.browser.focusWindow(null);
    expect(await world.storedObservedBuckets()).toEqual([]);
    expect(await world.storedIntervals()).toEqual([]);
  });

  it('keeps a monitored site as an interval and never observes it', async () => {
    const world = await createObservingWorld();
    await focusOnTab(world, 'https://m.facebook.com/feed');

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'm.facebook.com', startedAt: START, endedAt: START + 30 * SECOND },
    ]);
    expect(await world.storedObservedBuckets()).toEqual([]);
  });

  it('accumulates visits to the same site into the same bucket', async () => {
    const world = await createObservingWorld();
    const { windowId } = await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(20 * SECOND);
    await world.browser.focusWindow(null);
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(windowId);
    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedObservedBuckets()).toMatchObject([{ milliseconds: 50 * SECOND }]);
  });
});

describe('splitting observed time into local hours and days', () => {
  it.each([
    [
      'UTC across an hour and a midnight',
      'UTC',
      2 * HOUR,
      [
        ['2023-11-14', 22, 2_800 * SECOND],
        ['2023-11-14', 23, HOUR],
        ['2023-11-15', 0, 800 * SECOND],
      ],
    ],
    [
      'a half-hour zone (Asia/Kolkata) across a local hour',
      'Asia/Kolkata',
      40 * MINUTE,
      [
        ['2023-11-15', 3, 1_000 * SECOND],
        ['2023-11-15', 4, 1_400 * SECOND],
      ],
    ],
    [
      'America/Sao_Paulo across the local midnight',
      'America/Sao_Paulo',
      5 * HOUR,
      [
        ['2023-11-14', 19, 2_800 * SECOND],
        ['2023-11-14', 20, HOUR],
        ['2023-11-14', 21, HOUR],
        ['2023-11-14', 22, HOUR],
        ['2023-11-14', 23, HOUR],
        ['2023-11-15', 0, 800 * SECOND],
      ],
    ],
  ])('%s', async (_label, timeZone, duration, expected) => {
    const world = await createObservingWorld(timeZone);
    await focusOnTab(world, 'https://reddit.com/');

    world.clock.advance(duration);
    await world.browser.focusWindow(null);

    const buckets = await world.storedObservedBuckets();
    const summary = buckets.map(({ day, hour, milliseconds }) => [day, hour, milliseconds]).sort();
    expect(summary).toEqual(expected);
  });
});

describe('what is never recorded', () => {
  it.each([
    'http://localhost:3000/',
    'http://192.168.1.5/admin',
    'http://[::1]:8080/',
    'http://router/',
    'http://printer.local/',
    'http://tools.internal/',
    'http://nas.lan/',
    'http://hub.home/',
    'http://wiki.corp/',
  ])('ignores %s completely', async (url) => {
    const world = await createObservingWorld();
    await focusOnTab(world, url);

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedObservedBuckets()).toEqual([]);
    expect(await world.storedIntervals()).toEqual([]);
    expect(await loadTrackingState()).toMatchObject({ openObservedSession: null });
  });

  it('does not observe incognito windows by default, and does when incognito tracking is on', async () => {
    const world = await createObservingWorld();
    const windowId = world.browser.openWindow({ incognito: true });
    const tabId = world.browser.openTab(windowId, 'https://reddit.com/');
    await world.browser.activateTab(tabId);
    await world.browser.focusWindow(windowId);
    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);
    expect(await world.storedObservedBuckets()).toEqual([]);

    await updateSettings({ trackIncognito: true });
    await world.browser.focusWindow(windowId);
    await vi.waitFor(async () =>
      expect((await loadTrackingState()).openObservedSession).not.toBeNull(),
    );
    world.clock.advance(20 * SECOND);
    await world.browser.focusWindow(null);

    expect(await totalObserved(world)).toBe(20 * SECOND);
  });
});

describe('observed time follows the rules of monitored time', () => {
  it('stops counting while idle and while the screen is locked', async () => {
    const world = await createObservingWorld();
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(120);
    world.clock.advance(10 * MINUTE);
    await world.browser.userActive();
    world.clock.advance(5 * SECOND);
    await world.browser.lockScreen();
    world.clock.advance(10 * MINUTE);
    await world.browser.focusWindow(null);

    expect(await totalObserved(world)).toBe(15 * SECOND);
  });

  it('counts an idle full-screen window only when full screen counts as activity', async () => {
    await updateSettings({ fullscreenBehavior: 'counts-when-idle' });
    const world = await createObservingWorld();
    const { windowId } = await focusOnTab(world, 'https://reddit.com/');
    await world.browser.setWindowFullscreen(windowId, true);
    world.clock.advance(10 * SECOND);
    await world.browser.userInactiveFor(120);
    world.clock.advance(600 * SECOND);
    await world.browser.focusWindow(null);

    expect(await totalObserved(world)).toBe(610 * SECOND);
  });

  it('closes an observed session at the last heartbeat after a crash', async () => {
    const world = await createObservingWorld();
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(MINUTE);
    await world.fireHeartbeat();
    world.clock.advance(10 * MINUTE);
    world.restartWorker();

    await vi.waitFor(async () => expect(await totalObserved(world)).toBe(MINUTE));
    expect(await world.storedIntervals()).toEqual([]);
  });

  it('follows tab switches and navigation between observed and monitored sites', async () => {
    const world = await createObservingWorld();
    const { tabId } = await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(10 * SECOND);
    await world.browser.navigate(tabId, 'https://facebook.com/');
    world.clock.advance(20 * SECOND);
    await world.browser.navigate(tabId, 'https://news.ycombinator.com/');
    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', endedAt: START + 30 * SECOND },
    ]);
    const buckets = await world.storedObservedBuckets();
    const byHostname = Object.fromEntries(buckets.map((b) => [b.hostname, b.milliseconds]));
    expect(byHostname).toEqual({ 'reddit.com': 10 * SECOND, 'news.ycombinator.com': 30 * SECOND });
  });
});

describe('switching the mode while a site is focused', () => {
  it('records only from the moment it is turned on, and stops when turned off', async () => {
    const world = await createTrackingWorld(['facebook.com'], { timeZone: 'UTC' });
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(20 * SECOND);

    await updateSettings({ monitoringMode: 'all' });
    await vi.waitFor(async () =>
      expect((await loadTrackingState()).openObservedSession).toMatchObject({
        startedAt: START + 20 * SECOND,
      }),
    );
    world.clock.advance(30 * SECOND);
    await updateSettings({ monitoringMode: 'allowlist' });
    await vi.waitFor(async () =>
      expect((await loadTrackingState()).openObservedSession).toBeNull(),
    );
    world.clock.advance(60 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedObservedBuckets()).toMatchObject([{ milliseconds: 30 * SECOND }]);
  });
});
