import { fakeBrowser } from 'wxt/testing/fake-browser';
import { SECOND, START, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';
import { HEARTBEAT_ALARM_NAME } from './heartbeat-tracking';

const MINUTE = 60 * SECOND;

// Other named alarms (observed data cleanup, limits) live beside the heartbeat.
async function heartbeatAlarms() {
  return (await fakeBrowser.alarms.getAll()).filter((alarm) => alarm.name === HEARTBEAT_ALARM_NAME);
}

// Seam 1: heartbeat alarm, worker restarts and a fake clock in, stored intervals out.
describe('tracking resilience', () => {
  it('creates the one-minute heartbeat alarm once and keeps it across worker restarts', async () => {
    const world = await createTrackingWorld();
    await vi.waitFor(async () => expect(await heartbeatAlarms()).toHaveLength(1));
    const [alarm] = await heartbeatAlarms();
    world.restartWorker();
    await world.fireHeartbeat();

    expect(alarm).toMatchObject({ name: HEARTBEAT_ALARM_NAME, periodInMinutes: 1 });
    expect(await heartbeatAlarms()).toEqual([alarm]);
  });

  it('loses at most the time since the last heartbeat after a crash', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(MINUTE);
    await world.fireHeartbeat();
    world.clock.advance(50 * SECOND); // the worker dies here, unobserved
    world.clock.advance(10 * MINUTE); // and only comes back much later
    world.restartWorker();
    await vi.waitFor(async () => expect(await world.storedIntervals()).toHaveLength(1));

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + MINUTE },
    ]);
  });

  it('resumes counting from the restart when the user is still on the site', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');
    world.clock.advance(MINUTE);
    await world.fireHeartbeat();
    world.clock.advance(10 * MINUTE);
    world.restartWorker();
    await vi.waitFor(async () => expect(await world.storedIntervals()).toHaveLength(1));

    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + MINUTE },
      { startedAt: START + 11 * MINUTE, endedAt: START + 11 * MINUTE + 30 * SECOND },
    ]);
  });

  it('recovers at the heartbeat when the late alarm itself is the first sign of the gap', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');
    world.clock.advance(MINUTE);
    await world.fireHeartbeat();

    world.clock.advance(20 * MINUTE);
    await world.fireHeartbeat();

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + MINUTE },
    ]);
  });

  it('neither loses nor double counts time across a normal restart', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');

    world.clock.advance(MINUTE);
    await world.fireHeartbeat();
    world.clock.advance(25 * SECOND);
    world.restartWorker();
    world.clock.advance(25 * SECOND);
    await world.fireHeartbeat();
    world.clock.advance(5 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 115 * SECOND },
    ]);
  });

  it('keeps counting across steady heartbeats without storing partial intervals', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');

    for (let beat = 0; beat < 5; beat++) {
      world.clock.advance(MINUTE);
      await world.fireHeartbeat();
    }
    expect(await world.storedIntervals()).toEqual([]);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 5 * MINUTE },
    ]);
  });

  it('does not store anything for a heartbeat when nothing is being counted', async () => {
    const world = await createTrackingWorld();
    world.clock.advance(10 * MINUTE);
    await world.fireHeartbeat();
    expect(await world.storedIntervals()).toEqual([]);
  });

  it('does not store a visit shorter than one second', async () => {
    const world = await createTrackingWorld();
    await focusOnTab(world, 'https://facebook.com/');
    world.clock.advance(900);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toEqual([]);
  });

  it('merges consecutive visits to the same site separated by a few seconds', async () => {
    const world = await createTrackingWorld();
    const { windowId } = await focusOnTab(world, 'https://facebook.com/');
    world.clock.advance(20 * SECOND);
    await world.browser.focusWindow(null);
    world.clock.advance(3 * SECOND);
    await world.browser.focusWindow(windowId);
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 33 * SECOND },
    ]);
  });

  it('keeps visits apart when the gap is long or another site came in between', async () => {
    const world = await createTrackingWorld();
    const { windowId, tabId } = await focusOnTab(world, 'https://facebook.com/');
    const youtubeTab = world.browser.openTab(windowId, 'https://youtube.com/');
    world.clock.advance(20 * SECOND);
    await world.browser.activateTab(youtubeTab);
    world.clock.advance(3 * SECOND);
    await world.browser.activateTab(tabId);
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);
    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(windowId);
    world.clock.advance(10 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', endedAt: START + 20 * SECOND },
      { hostname: 'youtube.com', startedAt: START + 20 * SECOND, endedAt: START + 23 * SECOND },
      { hostname: 'facebook.com', startedAt: START + 23 * SECOND, endedAt: START + 33 * SECOND },
      { hostname: 'facebook.com', startedAt: START + 63 * SECOND, endedAt: START + 73 * SECOND },
    ]);
  });
});
