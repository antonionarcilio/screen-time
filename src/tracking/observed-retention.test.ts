import { expect, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addInterval } from '@/storage/interval-repository';
import { listLimits } from '@/storage/limit-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { turnMonitoringModeOff } from '@/storage/observed-data-controls';
import { addCategory, listCategories } from '@/storage/category-repository';
import { updateSettings } from '@/storage/settings-repository';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { addSiteLimit } from '@/testing/limit-world';
import { SECOND, START, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';
import { OBSERVED_CLEANUP_ALARM_NAME } from './observed-retention-cleanup';

const DAY = 24 * 60 * 60 * SECOND;
// START is 2023-11-14 22:13:20 UTC.
const TODAY = '2023-11-14';

type World = Awaited<ReturnType<typeof createTrackingWorld>>;

function observeOnDay(world: World, daysAgo: number, hostname = 'reddit.com') {
  const startedAt = START - daysAgo * DAY;
  return addObservedSpan(
    world.database,
    { hostname, startedAt, endedAt: startedAt + 60 * SECOND },
    'UTC',
  );
}

async function storedDays(world: World) {
  return (await world.storedObservedBuckets()).map((bucket) => bucket.day).sort();
}

// Seam 1: fake clock, fake alarms and an in-memory database drive the cleanup; stored data out.
describe('observed data retention cleanup', () => {
  it('deletes days before the cutoff and keeps the cutoff day itself when the alarm fires', async () => {
    const world = await createTrackingWorld([], { timeZone: 'UTC' });
    await updateSettings({ observedRetentionDays: 3 });
    for (const daysAgo of [0, 3, 4, 10]) await observeOnDay(world, daysAgo);

    await world.browser.fireAlarm(OBSERVED_CLEANUP_ALARM_NAME);

    await vi.waitFor(async () => expect(await storedDays(world)).toEqual(['2023-11-11', TODAY]));
  });

  it('cleans up when the worker starts, with nothing opened and no alarm', async () => {
    const world = await createTrackingWorld([], { timeZone: 'UTC' });
    await updateSettings({ observedRetentionDays: 1 });
    await observeOnDay(world, 1);
    await observeOnDay(world, 2);

    world.restartWorker();

    await vi.waitFor(async () => expect(await storedDays(world)).toEqual(['2023-11-13']));
  });

  it('uses the default of 90 days when nothing was configured', async () => {
    const world = await createTrackingWorld([], { timeZone: 'UTC' });
    await observeOnDay(world, 90);
    await observeOnDay(world, 91);

    await world.browser.fireAlarm(OBSERVED_CLEANUP_ALARM_NAME);

    await vi.waitFor(async () => expect(await storedDays(world)).toEqual(['2023-08-16']));
  });

  it('reads today in the time zone of the worker, not in UTC', async () => {
    const world = await createTrackingWorld([], { timeZone: 'Pacific/Kiritimati' });
    await updateSettings({ observedRetentionDays: 1 });
    // Local today is 2023-11-15 there (UTC+14), so the cutoff day is 2023-11-14.
    await addObservedSpan(
      world.database,
      { hostname: 'reddit.com', startedAt: START - DAY, endedAt: START - DAY + 60 * SECOND },
      'Pacific/Kiritimati',
    );
    await observeOnDay(world, 2);

    await world.browser.fireAlarm(OBSERVED_CLEANUP_ALARM_NAME);

    await vi.waitFor(async () => expect(await storedDays(world)).toEqual(['2023-11-14']));
  });

  it('keeps expiring observed data while the mode is off', async () => {
    const world = await createTrackingWorld([], { timeZone: 'UTC' });
    await updateSettings({ observedRetentionDays: 1, monitoringMode: 'allowlist' });
    await observeOnDay(world, 5);

    await world.browser.fireAlarm(OBSERVED_CLEANUP_ALARM_NAME);

    await vi.waitFor(async () => expect(await storedDays(world)).toEqual([]));
  });

  it('schedules its own periodic alarm, separate from the heartbeat', async () => {
    await createTrackingWorld([], { timeZone: 'UTC' });

    await vi.waitFor(async () => {
      const alarm = await fakeBrowser.alarms.get(OBSERVED_CLEANUP_ALARM_NAME);
      expect(alarm?.periodInMinutes).toBe(360);
    });
  });
});

async function seedMonitoredData(world: World) {
  await addInterval(world.database, {
    hostname: 'facebook.com',
    startedAt: START - 200 * DAY,
    endedAt: START - 200 * DAY + 60 * SECOND,
  });
  await addCategory({ name: 'Social', color: '#ff0000' });
  return addSiteLimit('facebook.com');
}

describe('monitored data is never touched by retention, delete-all or the off flow', () => {
  it('survives the cleanup, delete-all and a delete-now off flow', async () => {
    const world = await createTrackingWorld(['facebook.com'], { timeZone: 'UTC' });
    const limit = await seedMonitoredData(world);
    await updateSettings({ observedRetentionDays: 1, monitoringMode: 'all' });
    await observeOnDay(world, 30);
    const intervalsBefore = await world.storedIntervals();

    await world.browser.fireAlarm(OBSERVED_CLEANUP_ALARM_NAME);
    await vi.waitFor(async () => expect(await world.storedObservedBuckets()).toEqual([]));
    await observeOnDay(world, 0);
    await turnMonitoringModeOff(world.database, 'delete');

    expect(await world.storedObservedBuckets()).toEqual([]);
    expect(await world.storedIntervals()).toEqual(intervalsBefore);
    expect(intervalsBefore).toHaveLength(1);
    expect((await listLimits()).map((stored) => stored.id)).toEqual([limit.id]);
    expect(await listCategories()).toHaveLength(1);
  });
});

describe('turning the monitoring mode off', () => {
  async function observeRedditFor90Seconds() {
    const world = await createTrackingWorld(['facebook.com'], { timeZone: 'UTC' });
    await world.setMonitoringMode('all');
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(90 * SECOND);
    return world;
  }

  it('"keep" stops recording but leaves the totals for the retention to expire', async () => {
    const world = await observeRedditFor90Seconds();

    await turnMonitoringModeOff(world.database, 'keep');

    await vi.waitFor(async () =>
      expect(await world.storedObservedBuckets()).toMatchObject([
        { hostname: 'reddit.com', milliseconds: 90 * SECOND },
      ]),
    );
    world.clock.advance(60 * SECOND);
    await world.fireHeartbeat();
    await world.browser.focusWindow(null);
    expect((await world.storedObservedBuckets())[0]?.milliseconds).toBe(90 * SECOND);
  });

  it('"delete" clears the totals at once, including the span still open, and stops recording', async () => {
    const world = await observeRedditFor90Seconds();

    await turnMonitoringModeOff(world.database, 'delete');

    expect(await world.storedObservedBuckets()).toEqual([]);
    await vi.waitFor(async () =>
      expect((await loadTrackingState()).openObservedSession).toBeNull(),
    );
    world.clock.advance(60 * SECOND);
    await world.browser.focusWindow(null);
    expect(await world.storedObservedBuckets()).toEqual([]);
  });
});
