import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addMonitoringRule, setMonitoringRuleEnabled } from '@/storage/monitoring-rule-repository';
import { listIntervalsInRange } from '@/storage/interval-repository';
import { createFakeClock } from '@/testing/fake-clock';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { createSimulatedBrowser } from '@/testing/simulated-browser';
import { registerTrackingListeners } from './register-tracking-listeners';

const START = 1_700_000_000_000;
const SECOND = 1_000;

// Seam 1: simulated browser events in, stored intervals out.
async function setUp(monitoredHostnames = ['facebook.com', 'youtube.com']) {
  for (const hostnamePattern of monitoredHostnames) {
    await addMonitoringRule({ hostnamePattern, displayName: hostnamePattern, enabled: true });
  }
  const clock = createFakeClock(START);
  const database = createMemoryScreenTimeDatabase();
  const browser = createSimulatedBrowser();
  const dependencies = { database, now: clock.now };
  let stop = registerTrackingListeners(dependencies);
  return {
    browser,
    clock,
    storedIntervals: () => listIntervalsInRange(database, 0, START * 2),
    // A restarted worker has no memory: listeners are gone and registered again, session storage stays.
    restartWorker() {
      stop();
      stop = registerTrackingListeners(dependencies);
    },
  };
}

async function focusOnTab(setUpResult: Awaited<ReturnType<typeof setUp>>, url: string) {
  const { browser } = setUpResult;
  const windowId = browser.openWindow();
  const tabId = browser.openTab(windowId, url);
  await browser.activateTab(tabId);
  await browser.focusWindow(windowId);
  return { windowId, tabId };
}

describe('time tracking', () => {
  it('stores an interval for the active tab of the focused window', async () => {
    const world = await setUp();
    await focusOnTab(world, 'https://www.facebook.com/home?ref=1');

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 30 * SECOND },
    ]);
  });

  it('closes one interval and opens the next when switching tabs', async () => {
    const world = await setUp();
    const { windowId, tabId } = await focusOnTab(world, 'https://facebook.com/');
    const youtubeTab = world.browser.openTab(windowId, 'https://m.youtube.com/watch?v=1');

    world.clock.advance(10 * SECOND);
    await world.browser.activateTab(youtubeTab);
    world.clock.advance(20 * SECOND);
    await world.browser.activateTab(tabId);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 10 * SECOND },
      { hostname: 'm.youtube.com', startedAt: START + 10 * SECOND, endedAt: START + 30 * SECOND },
    ]);
  });

  it('stops counting when the window loses focus and resumes when it returns', async () => {
    const world = await setUp();
    const { windowId } = await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);
    world.clock.advance(60 * SECOND);
    await world.browser.focusWindow(windowId);
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
      { startedAt: START + 70 * SECOND, endedAt: START + 75 * SECOND },
    ]);
  });

  it('splits a tab between sites when it navigates to another site', async () => {
    const world = await setUp();
    const { tabId } = await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(10 * SECOND);
    await world.browser.navigate(tabId, 'https://www.youtube.com/');
    world.clock.advance(20 * SECOND);
    await world.browser.navigate(tabId, 'https://example.org/');

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', endedAt: START + 10 * SECOND },
      { hostname: 'youtube.com', startedAt: START + 10 * SECOND, endedAt: START + 30 * SECOND },
    ]);
  });

  it('keeps one interval when the tab navigates inside the same site', async () => {
    const world = await setUp();
    const { tabId } = await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(10 * SECOND);
    await world.browser.navigate(tabId, 'https://facebook.com/groups?q=secret');
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 20 * SECOND },
    ]);
  });

  it('ignores a background tab navigating and a tab activated in an unfocused window', async () => {
    const world = await setUp();
    const { windowId } = await focusOnTab(world, 'https://facebook.com/');
    const backgroundTab = world.browser.openTab(windowId, 'https://example.org/');
    const otherWindow = world.browser.openWindow();
    const otherTab = world.browser.openTab(otherWindow, 'https://youtube.com/');

    world.clock.advance(10 * SECOND);
    await world.browser.navigate(backgroundTab, 'https://youtube.com/');
    await world.browser.activateTab(otherTab);
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 20 * SECOND },
    ]);
  });

  it('never stores a hostname that matches no enabled rule', async () => {
    const world = await setUp(['facebook.com']);
    const { tabId } = await focusOnTab(world, 'https://news.example.org/article');

    world.clock.advance(10 * SECOND);
    await world.browser.navigate(tabId, 'https://notfacebook.com/');
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toEqual([]);
    expect(JSON.stringify(await fakeBrowser.storage.session.get(null))).not.toContain('example');
  });

  it.each([
    'chrome://extensions',
    'chrome-extension://abcdefgh/options.html',
    'file:///home/user/facebook.com/page.html',
    'about:blank',
    'ftp://facebook.com/file',
    'view-source:https://facebook.com/',
  ])('ignores the non-http(s) page %s', async (url) => {
    const world = await setUp();
    await focusOnTab(world, url);

    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toEqual([]);
  });

  it('ignores incognito windows', async () => {
    const world = await setUp();
    const windowId = world.browser.openWindow({ incognito: true });
    await world.browser.activateTab(world.browser.openTab(windowId, 'https://facebook.com/'));
    await world.browser.focusWindow(windowId);

    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toEqual([]);
  });

  it('does not lose or double count the interval in progress across a worker restart', async () => {
    const world = await setUp();
    const { windowId, tabId } = await focusOnTab(world, 'https://facebook.com/');
    const youtubeTab = world.browser.openTab(windowId, 'https://youtube.com/');

    world.clock.advance(60 * SECOND);
    world.restartWorker();
    world.clock.advance(30 * SECOND);
    await world.browser.activateTab(youtubeTab);
    world.restartWorker();
    world.clock.advance(15 * SECOND);
    await world.browser.activateTab(tabId);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 90 * SECOND },
      { hostname: 'youtube.com', startedAt: START + 90 * SECOND, endedAt: START + 105 * SECOND },
    ]);
  });

  it('starts counting at browser start when a monitored tab is already focused', async () => {
    const world = await setUp();
    const windowId = world.browser.openWindow();
    await world.browser.activateTab(world.browser.openTab(windowId, 'https://facebook.com/'));
    await world.browser.focusWindow(windowId);
    fakeBrowser.storage.session.clear();
    world.restartWorker();

    await fakeBrowser.runtime.onStartup.trigger();
    world.clock.advance(20 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 20 * SECOND },
    ]);
  });

  it('applies a rule added or disabled while a tab is focused', async () => {
    const world = await setUp(['youtube.com']);
    await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(10 * SECOND);
    const rule = await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: true,
    });
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START + 10 * SECOND, endedAt: START + 20 * SECOND },
    ]);
    expect(rule.enabled).toBe(true);
  });

  it('stops counting a site as soon as its rule is disabled', async () => {
    const world = await setUp([]);
    const rule = await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: true,
    });
    await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(10 * SECOND);
    await setMonitoringRuleEnabled(rule.id, false);
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 10 * SECOND },
    ]);
  });

  it('stores only the hostname and UTC times, never the URL, title or query', async () => {
    const world = await setUp();
    await focusOnTab(world, 'https://www.facebook.com/messages/t/123?token=secret#frag');

    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    const [stored] = await world.storedIntervals();
    expect(Object.keys(stored!).sort()).toEqual(['endedAt', 'hostname', 'id', 'startedAt']);
    expect(JSON.stringify(stored)).not.toMatch(/secret|messages|frag|https/);
  });
});
