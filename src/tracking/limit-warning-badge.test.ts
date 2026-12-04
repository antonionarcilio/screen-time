import { vi } from 'vitest';
import { limitDayBounds } from '@/core/limits/limit-usage';
import {
  MINUTE,
  addSiteLimit,
  scheduledWarningAlarmTime,
  setLimitEnabled,
  updateLimit,
} from '@/testing/limit-world';
import {
  START,
  focusOnTab,
  createTrackingWorld,
  type TrackingWorld,
} from '@/testing/tracking-world';
import { LIMIT_ALARM_NAME } from '@/tracking/limit-enforcer';
import { WARNING_ALARM_NAME, WARNING_BADGE_COLOR } from '@/tracking/limit-warning-badge';

const FACEBOOK = 'https://facebook.com/home';
const YOUTUBE = 'https://youtube.com/';

// Midnight is read in a fixed zone so "today" does not depend on the machine running the tests.
beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

// Counts `minutes` on facebook and leaves it, so the next focus starts with that usage on record.
async function useMinutesOnFacebook(world: TrackingWorld, minutes: number) {
  await focusOnTab(world, FACEBOOK);
  world.clock.advance(minutes * MINUTE);
  await world.browser.focusWindow(null);
}

// The heartbeat beats every minute; a longer silence would look like a dead worker and close the interval.
async function stayOnSiteFor(world: TrackingWorld, minutes: number) {
  for (let minute = 0; minute < minutes; minute++) {
    world.clock.advance(MINUTE);
    await world.fireHeartbeat();
  }
}

async function expectBadge(world: TrackingWorld, text: string) {
  await vi.waitFor(() => expect(world.browser.badgeText()).toBe(text));
}

// Seam 1: simulated browser events in, badge text and colour and scheduled alarms out.
describe('the warning at 80% on the extension icon', () => {
  it('shows the used percent in the warning colour when the site is at or above 80%', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useMinutesOnFacebook(world, 8.5);

    await focusOnTab(world, FACEBOOK);

    await expectBadge(world, '85%');
    expect(world.browser.badgeColor()).toBe(WARNING_BADGE_COLOR);
  });

  it('stays silent below 80%', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useMinutesOnFacebook(world, 7);

    await focusOnTab(world, FACEBOOK);
    await vi.waitFor(async () => expect(await scheduledWarningAlarmTime()).toBeDefined());

    expect(world.browser.badgeText()).toBe('');
  });

  it('appears at the moment 80% is crossed while staying on the site', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await focusOnTab(world, FACEBOOK);
    await vi.waitFor(async () =>
      expect(await scheduledWarningAlarmTime()).toBe(START + 8 * MINUTE),
    );
    expect(world.browser.badgeText()).toBe('');

    world.clock.advance(8 * MINUTE);
    await world.browser.fireAlarm(WARNING_ALARM_NAME);

    await expectBadge(world, '80%');
    expect(world.browser.badgeColor()).toBe(WARNING_BADGE_COLOR);
  });

  it('follows the chosen warning minutes instead of 80%', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10, warningMinutes: 4 });
    await useMinutesOnFacebook(world, 7);

    await focusOnTab(world, FACEBOOK);

    await expectBadge(world, '70%');
  });

  it('schedules the badge for the moment the chosen minutes are left', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10, warningMinutes: 2 });

    await focusOnTab(world, FACEBOOK);

    await vi.waitFor(async () =>
      expect(await scheduledWarningAlarmTime()).toBe(START + 8 * MINUTE),
    );
    expect(world.browser.badgeText()).toBe('');
  });

  it('is backed up by the heartbeat when the alarm never fires', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await focusOnTab(world, FACEBOOK);

    await stayOnSiteFor(world, 9);

    await expectBadge(world, '90%');
  });

  it('clears when the user moves to a site without a close limit or leaves the browser', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useMinutesOnFacebook(world, 9);
    const { tabId } = await focusOnTab(world, FACEBOOK);
    await expectBadge(world, '90%');

    await world.browser.navigate(tabId, YOUTUBE);
    await expectBadge(world, '');

    await world.browser.navigate(tabId, FACEBOOK);
    await expectBadge(world, '90%');
    await world.browser.focusWindow(null);
    await expectBadge(world, '');
  });

  it('clears when another tab of the same window is activated', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useMinutesOnFacebook(world, 9);
    const { windowId } = await focusOnTab(world, FACEBOOK);
    await expectBadge(world, '90%');

    await world.browser.activateTab(world.browser.openTab(windowId, YOUTUBE));

    await expectBadge(world, '');
  });

  it('clears on a new day, even while the user stays on the site', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 60 });
    await useMinutesOnFacebook(world, 50);
    await focusOnTab(world, FACEBOOK);
    await expectBadge(world, '83%');
    const midnight = limitDayBounds(world.clock.now(), 'UTC').end;
    await vi.waitFor(async () => expect(await scheduledWarningAlarmTime()).toBe(midnight));

    world.clock.advance(midnight - world.clock.now());
    await world.browser.fireAlarm(WARNING_ALARM_NAME);

    await expectBadge(world, '');
  });

  it('clears when the limit is paused, and never shows for a paused limit', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useMinutesOnFacebook(world, 9);
    await focusOnTab(world, FACEBOOK);
    await expectBadge(world, '90%');

    await setLimitEnabled(limit.id, false);
    await expectBadge(world, '');

    world.clock.advance(MINUTE);
    await world.fireHeartbeat();
    await vi.waitFor(async () => expect(await scheduledWarningAlarmTime()).toBeUndefined());
    expect(world.browser.badgeText()).toBe('');
  });

  it('does not warn for a limit that was paused from the start', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10, enabled: false });
    await useMinutesOnFacebook(world, 9);

    await focusOnTab(world, FACEBOOK);
    world.clock.advance(MINUTE);
    await world.fireHeartbeat();

    await vi.waitFor(async () => expect(await scheduledWarningAlarmTime()).toBeUndefined());
    expect(world.browser.badgeText()).toBe('');
  });

  it('clears when the limit is exhausted: the block takes over', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await focusOnTab(world, FACEBOOK);
    await stayOnSiteFor(world, 9);
    await expectBadge(world, '90%');

    world.clock.advance(MINUTE);
    await world.browser.fireAlarm(LIMIT_ALARM_NAME);

    await expectBadge(world, '');
    await vi.waitFor(() => expect(world.browser.redirects()).toHaveLength(1));
  });

  it('does not warn on opening an exhausted site: it is redirected instead', async () => {
    const world = await createTrackingWorld();
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useMinutesOnFacebook(world, 10);

    await focusOnTab(world, FACEBOOK);

    await vi.waitFor(() => expect(world.browser.redirects()).toHaveLength(1));
    expect(world.browser.badgeText()).toBe('');
  });

  it('clears when the allowance is raised and warns again when the new one is close', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await useMinutesOnFacebook(world, 9);
    await focusOnTab(world, FACEBOOK);
    await expectBadge(world, '90%');

    await updateLimit(limit.id, { ...limit, allowanceMinutes: 30 });
    await expectBadge(world, '');
    await vi.waitFor(async () =>
      expect(await scheduledWarningAlarmTime()).toBe(START + 9 * MINUTE + 15 * MINUTE),
    );
  });
});
