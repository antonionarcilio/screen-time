import { vi } from 'vitest';
import { removeCategory } from '@/storage/category-repository';
import {
  addCategoryLimit,
  addCategoryWithSites,
  moveSiteToCategory,
} from '@/testing/category-limit-world';
import {
  MINUTE,
  addSiteLimit,
  createTrackingWorld,
  expectedBlockPageUrl,
  scheduledLimitAlarmTime,
  updateLimit,
} from '@/testing/limit-world';
import { LIMIT_ALARM_NAME } from '@/tracking/limit-enforcer';
import { START, focusOnTab, type TrackingWorld } from '@/testing/tracking-world';

const FACEBOOK = 'https://facebook.com/home';
const YOUTUBE = 'https://youtube.com/watch';
const REDDIT = 'https://reddit.com/r/all';
const SITES = ['facebook.com', 'youtube.com', 'reddit.com'];

// Midnight is read in a fixed zone so "today" does not depend on the machine running the tests.
beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

/** Uses `minutes` on a site and then leaves the browser, so the time is a stored interval. */
async function spendMinutes(world: TrackingWorld, url: string, minutes: number) {
  await focusOnTab(world, url);
  world.clock.advance(minutes * MINUTE);
  await world.browser.focusWindow(null);
}

function lastRedirect(world: TrackingWorld) {
  return world.browser.redirects().at(-1);
}

// Seam 1: simulated browser events and fake alarms in, redirects and alarms out.
describe('a category limit', () => {
  it('blocks every site of the category once the sum of their time reaches the allowance', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com', 'youtube.com']);
    const limit = await addCategoryLimit(category.id, { allowanceMinutes: 10 });
    await spendMinutes(world, FACEBOOK, 6);
    const { tabId } = await focusOnTab(world, YOUTUBE);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 10 * MINUTE));

    world.clock.advance(4 * MINUTE);
    await world.browser.fireAlarm(LIMIT_ALARM_NAME);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(limit.id, YOUTUBE) },
      ]),
    );
    const facebook = await focusOnTab(world, FACEBOOK);
    await vi.waitFor(() =>
      expect(lastRedirect(world)).toEqual({
        tabId: facebook.tabId,
        url: expectedBlockPageUrl(limit.id, FACEBOOK),
      }),
    );
  });

  it('leaves the sites outside the category alone', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com']);
    await addCategoryLimit(category.id, { allowanceMinutes: 10 });
    await spendMinutes(world, FACEBOOK, 10);

    const { tabId } = await focusOnTab(world, REDDIT);
    await world.fireHeartbeat();

    expect(world.browser.redirects()).toEqual([]);
    expect(world.browser.tabUrl(tabId)).toBe(REDDIT);
  });

  it('counts the interval in progress, so the heartbeat blocks the tab that is using the time', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com', 'youtube.com']);
    const limit = await addCategoryLimit(category.id, { allowanceMinutes: 10 });
    await spendMinutes(world, YOUTUBE, 4);
    const { tabId } = await focusOnTab(world, FACEBOOK);

    // One beat per minute, like the real alarm: a longer silence would look like a dead worker.
    for (let minute = 0; minute < 5; minute++) {
      world.clock.advance(MINUTE);
      await world.fireHeartbeat();
    }
    expect(world.browser.redirects()).toEqual([]);
    world.clock.advance(MINUTE);
    await world.fireHeartbeat();

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(limit.id, FACEBOOK) },
      ]),
    );
  });

  it('never blocks while paused', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com']);
    await addCategoryLimit(category.id, { allowanceMinutes: 10, enabled: false });
    await spendMinutes(world, FACEBOOK, 30);

    await focusOnTab(world, FACEBOOK);
    await world.fireHeartbeat();

    expect(world.browser.redirects()).toEqual([]);
    expect(await scheduledLimitAlarmTime()).toBeUndefined();
  });
});

describe('a site with its own limit inside a category with a limit', () => {
  it('is blocked by the category when the category ran out first, and the page names it', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com', 'youtube.com']);
    const categoryLimit = await addCategoryLimit(category.id, { allowanceMinutes: 15 });
    await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await spendMinutes(world, YOUTUBE, 10);
    await spendMinutes(world, FACEBOOK, 10);

    const { tabId } = await focusOnTab(world, FACEBOOK);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(categoryLimit.id, FACEBOOK) },
      ]),
    );
  });

  it('is blocked by the site when the site ran out first, and the page names it', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com', 'youtube.com']);
    await addCategoryLimit(category.id, { allowanceMinutes: 25 });
    const siteLimit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await spendMinutes(world, FACEBOOK, 10);
    await spendMinutes(world, YOUTUBE, 15);

    const { tabId } = await focusOnTab(world, FACEBOOK);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(siteLimit.id, FACEBOOK) },
      ]),
    );
  });

  it('names the site when both run out at the same instant', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com']);
    await addCategoryLimit(category.id, { allowanceMinutes: 10 });
    const siteLimit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await spendMinutes(world, FACEBOOK, 10);

    const { tabId } = await focusOnTab(world, FACEBOOK);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(siteLimit.id, FACEBOOK) },
      ]),
    );
  });
});

describe('moving a site to another category', () => {
  it('moves its time between the budgets for blocking', async () => {
    const world = await createTrackingWorld(SITES);
    const social = await addCategoryWithSites('Social', ['facebook.com', 'youtube.com']);
    const limit = await addCategoryLimit(social.id, { allowanceMinutes: 10 });
    await spendMinutes(world, FACEBOOK, 10);
    const { tabId } = await focusOnTab(world, YOUTUBE);
    await vi.waitFor(() => expect(world.browser.redirects()).toHaveLength(1));

    await moveSiteToCategory('facebook.com', undefined);
    await world.browser.navigate(tabId, YOUTUBE);

    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 20 * MINUTE));
    expect(world.browser.redirects()).toHaveLength(1);
    expect(lastRedirect(world)?.url).toBe(expectedBlockPageUrl(limit.id, YOUTUBE));
  });

  it('blocks the focused tab as soon as a site that used its time joins an exhausted category', async () => {
    const world = await createTrackingWorld(SITES);
    const social = await addCategoryWithSites('Social', ['youtube.com']);
    const limit = await addCategoryLimit(social.id, { allowanceMinutes: 10 });
    await spendMinutes(world, FACEBOOK, 10);
    const { tabId } = await focusOnTab(world, YOUTUBE);
    await world.fireHeartbeat();
    expect(world.browser.redirects()).toEqual([]);

    await moveSiteToCategory('facebook.com', social.id);

    await vi.waitFor(() =>
      expect(world.browser.redirects()).toEqual([
        { tabId, url: expectedBlockPageUrl(limit.id, YOUTUBE) },
      ]),
    );
  });
});

describe('the exhaustion alarm with several applicable limits', () => {
  it('is scheduled for the earliest exhaustion and follows limit, rule and category changes', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com', 'youtube.com']);
    const categoryLimit = await addCategoryLimit(category.id, { allowanceMinutes: 10 });
    await addSiteLimit('facebook.com', { allowanceMinutes: 30 });
    await focusOnTab(world, FACEBOOK);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 10 * MINUTE));

    await updateLimit(categoryLimit.id, { ...categoryLimit, allowanceMinutes: 40 });
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 30 * MINUTE));

    await updateLimit(categoryLimit.id, { ...categoryLimit, allowanceMinutes: 20 });
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 20 * MINUTE));

    await moveSiteToCategory('facebook.com', undefined);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 30 * MINUTE));

    await removeCategory(category.id);
    await moveSiteToCategory('facebook.com', undefined);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 30 * MINUTE));
  });

  it('is cleared when the category with the earliest limit is deleted', async () => {
    const world = await createTrackingWorld(SITES);
    const category = await addCategoryWithSites('Social', ['facebook.com']);
    await addCategoryLimit(category.id, { allowanceMinutes: 10 });
    await focusOnTab(world, FACEBOOK);
    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBe(START + 10 * MINUTE));

    await removeCategory(category.id);

    await vi.waitFor(async () => expect(await scheduledLimitAlarmTime()).toBeUndefined());
  });
});
