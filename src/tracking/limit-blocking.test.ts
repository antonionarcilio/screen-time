import { expect, vi } from 'vitest';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { updateSettings } from '@/storage/settings-repository';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import {
  MINUTE,
  addSiteLimit,
  createTrackingWorld,
  expectedBlockPageUrl,
  scheduledLimitAlarmTime,
  setLimitEnabled,
  updateLimit,
} from '@/testing/limit-world';
import { LIMIT_ALARM_NAME } from '@/tracking/limit-enforcer';
import { START, focusOnTab, type TrackingWorld } from '@/testing/tracking-world';

const FACEBOOK = 'https://facebook.com/home';

// Midnight is read in a fixed zone so "today" does not depend on the machine running the tests.
beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

async function useUpAllowance(world: TrackingWorld, minutes: number) {
  const { windowId } = await focusOnTab(world, FACEBOOK);
  world.clock.advance(minutes * MINUTE);
  await world.browser.focusWindow(null);
  return windowId;
}

// Seam 1: simulated browser events and fake alarms in, redirects, alarms and stored intervals out.
describe('blocking a site whose limit is exhausted', () => {
  it('redirects the active tab to the block page when the alarm reports the allowance used up', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    const { tabId } = await focusOnTab(world, FACEBOOK);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 10 * MINUTE));

    world.clock.advance(10 * MINUTE);
    await world.browser.fireAlarm(LIMIT_ALARM_NAME);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(limit.id, FACEBOOK) },
      ]),
    );
    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'facebook.com', startedAt: START, endedAt: START + 10 * MINUTE },
    ]);
  });

  it('redirects an exhausted site opened later before any time counts for it', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 10);

    const { tabId } = await focusOnTab(world, FACEBOOK);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(limit.id, FACEBOOK) },
      ]),
    );
    expect((await loadTrackingState()).openInterval).toBeNull();
    world.clock.advance(5 * MINUTE);
    await world.browser.focusWindow(null);
    expect(await world.storedIntervals()).toHaveLength(1);
  });

  it('redirects a tab that navigates to an exhausted site', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 10);
    const { tabId } = await focusOnTab(world, 'https://youtube.com/watch');

    await world.browser.navigate(tabId, FACEBOOK);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(limit.id, FACEBOOK) },
      ]),
    );
    expect((await loadTrackingState()).openInterval).toBeNull();
  });

  it('redirects a background tab on an exhausted site when it becomes active', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    const windowId = await useUpAllowance(world, 10);
    const backgroundTab = world.browser.openTab(windowId, FACEBOOK);
    const { tabId: otherTab } = await focusOnTab(world, 'https://youtube.com/');
    expect(world.browser.redirects()).toEqual([]);

    await world.browser.activateTab(backgroundTab);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId: backgroundTab, url: expectedBlockPageUrl(limit.id, FACEBOOK) },
      ]),
    );
    expect(world.browser.tabUrl(otherTab)).toBe('https://youtube.com/');
  });

  it('covers the subdomains of the limited site', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 10);

    const { tabId } = await focusOnTab(world, 'https://m.facebook.com/home');

    await vi.waitFor(() => expect(world.browser.redirects()).toMatchObject([{ tabId }]));
  });

  it('never blocks a site that has no limit', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    const { tabId } = await focusOnTab(world, 'https://youtube.com/');

    world.clock.advance(300 * MINUTE);
    await world.fireHeartbeat();
    await world.browser.focusWindow(null);

    expect(world.browser.redirects()).toEqual([]);
    expect(world.browser.tabUrl(tabId)).toBe('https://youtube.com/');
    expect(await scheduledLimitAlarmTime()).toBeUndefined();
  });

  it('never blocks while the limit is paused, and blocks again when it resumes', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10, enabled: false });
    await useUpAllowance(world, 30);

    await focusOnTab(world, FACEBOOK);
    expect(world.browser.redirects()).toEqual([]);
    expect(await scheduledLimitAlarmTime()).toBeUndefined();

    await setLimitEnabled(limit.id, true);
    await vi.waitFor(() => expect(world.browser.redirects()).toHaveLength(1));
  });

  it('counts nothing while the tab shows the block page', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 10);
    await focusOnTab(world, FACEBOOK);
    await vi.waitFor(() => expect(world.browser.redirects()).toHaveLength(1));

    world.clock.advance(20 * MINUTE);
    await world.fireHeartbeat();
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toHaveLength(1);
  });
});

describe('the exhaustion alarm', () => {
  it('is scheduled for the moment the allowance runs out, counting time already used', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 4);

    await focusOnTab(world, FACEBOOK);

    await vi.waitFor(async () =>
      expect(await scheduledLimitAlarmTime()).toBe(START + 4 * MINUTE + 6 * MINUTE),
    );
  });

  it('moves when the allowance is edited and is cleared when the limit is paused', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await focusOnTab(world, FACEBOOK);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 10 * MINUTE));

    await updateLimit(limit.id, { ...limit, allowanceMinutes: 25 });
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 25 * MINUTE));

    await setLimitEnabled(limit.id, false);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBeUndefined());
  });

  it('is cleared when the user moves to a site without a limit or leaves the browser', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    const { tabId } = await focusOnTab(world, FACEBOOK);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBeDefined());

    await world.browser.navigate(tabId, 'https://youtube.com/');
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBeUndefined());

    await world.browser.navigate(tabId, FACEBOOK);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBeDefined());
    await world.browser.focusWindow(null);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBeUndefined());
  });

  it('is not scheduled when the allowance would outlast the day', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 1440 });

    await focusOnTab(world, FACEBOOK);
    await world.fireHeartbeat();

    expect(await scheduledLimitAlarmTime()).toBeUndefined();
  });

  it('is backed up by the heartbeat when the alarm never fires', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    const { tabId } = await focusOnTab(world, FACEBOOK);

    // One beat per minute, like the real alarm: a longer silence would look like a dead worker.
    for (let minute = 0; minute < 11; minute++) {
      world.clock.advance(MINUTE);
      await world.fireHeartbeat();
    }

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(limit.id, FACEBOOK) },
      ]),
    );
    expect(await world.storedIntervals()).toMatchObject([{ endedAt: START + 10 * MINUTE }]);
  });
});

describe('the day reset', () => {
  it('stops blocking at local midnight', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 10);
    const midnight = limitDayBounds(world.clock.now(), 'UTC').end;
    world.clock.advance(midnight - world.clock.now());

    const { tabId } = await focusOnTab(world, FACEBOOK);
    world.clock.advance(MINUTE);
    await world.browser.focusWindow(null);

    expect(world.browser.redirects()).toEqual([]);
    expect(world.browser.tabUrl(tabId)).toBe(FACEBOOK);
    expect(await world.storedIntervals()).toHaveLength(2);
  });
});

describe('incognito windows', () => {
  async function focusOnIncognitoFacebook(world: TrackingWorld) {
    const windowId = world.browser.openWindow({ incognito: true });
    const tabId = world.browser.openTab(windowId, FACEBOOK);
    await world.browser.activateTab(tabId);
    await world.browser.focusWindow(windowId);
  }

  it('are not enforced by default', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 10);

    await focusOnIncognitoFacebook(world);
    await world.fireHeartbeat();

    expect(world.browser.redirects()).toEqual([]);
  });

  it('are enforced when incognito tracking is on', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, 10);
    await updateSettings({ trackIncognito: true });
    await new Promise((resolve) => setTimeout(resolve, 50));

    await focusOnIncognitoFacebook(world);

    await vi.waitFor(() => expect(world.browser.redirects()).toHaveLength(1));
  });
});
