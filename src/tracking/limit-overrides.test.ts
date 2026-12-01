import { vi } from 'vitest';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { buildBackupDocument, serializeBackupDocument } from '@/storage/backup-export';
import { listOverridesOfDay, recordLimitOverride } from '@/storage/limit-override-repository';
import { readLocalValue } from '@/platform/local-storage';
import {
  MINUTE,
  addSiteLimit,
  createTrackingWorld,
  expectedBlockPageUrl,
  scheduledLimitAlarmTime,
  takeExit,
  todayKeyOf,
} from '@/testing/limit-world';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { LIMIT_ALARM_NAME } from '@/tracking/limit-enforcer';
import { START, focusOnTab, type TrackingWorld } from '@/testing/tracking-world';

const FACEBOOK = 'https://facebook.com/home';
const YOUTUBE = 'https://youtube.com/watch';

beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

/** Uses the allowance of a site up, then leaves the browser, so its next visit is screened. */
async function useUpAllowance(world: TrackingWorld, url: string, minutes: number) {
  const { windowId } = await focusOnTab(world, url);
  world.clock.advance(minutes * MINUTE);
  await world.browser.focusWindow(null);
  return windowId;
}

async function expectBlocked(world: TrackingWorld, redirectCount: number) {
  await vi.waitFor(() => expect(world.browser.redirects()).toHaveLength(redirectCount));
}

// Seam 1: simulated browser, fake clock and alarms in; redirects, alarms, intervals and storage out.
describe('soft block extra minutes', () => {
  it('raise that day allowance: the block lifts, then blocks again after the new allowance is used', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10, extraMinutes: 5 });
    await useUpAllowance(world, FACEBOOK, 10);
    const { tabId } = await focusOnTab(world, FACEBOOK);
    await expectBlocked(world, 1);

    await takeExit(world, limit.id, 'extra-minutes');
    await world.browser.navigate(tabId, FACEBOOK);

    await vi.waitFor(async () =>
      expect(await scheduledLimitAlarmTime()).toBe(world.clock.now() + 5 * MINUTE),
    );
    expect(world.browser.redirects()).toHaveLength(1);
    world.clock.advance(5 * MINUTE);
    await world.browser.fireAlarm(LIMIT_ALARM_NAME);
    await expectBlocked(world, 2);
    expect(world.browser.redirects()[1]).toEqual({
      tabId,
      url: expectedBlockPageUrl(limit.id, FACEBOOK),
    });
  });

  it('can be taken repeatedly, each grant adding the limit extra minutes again', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10, extraMinutes: 5 });
    await useUpAllowance(world, FACEBOOK, 10);
    const { tabId } = await focusOnTab(world, FACEBOOK);
    await expectBlocked(world, 1);

    await takeExit(world, limit.id, 'extra-minutes');
    await world.browser.navigate(tabId, FACEBOOK);
    world.clock.advance(5 * MINUTE);
    await world.browser.fireAlarm(LIMIT_ALARM_NAME);
    await expectBlocked(world, 2);

    await takeExit(world, limit.id, 'extra-minutes');
    await world.browser.navigate(tabId, FACEBOOK);
    await vi.waitFor(async () =>
      expect(await scheduledLimitAlarmTime()).toBe(world.clock.now() + 5 * MINUTE),
    );
    expect(world.browser.redirects()).toHaveLength(2);
  });

  it('keep counting as real time in the stored usage', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10, extraMinutes: 5 });
    await useUpAllowance(world, FACEBOOK, 10);
    const { tabId } = await focusOnTab(world, FACEBOOK);
    await expectBlocked(world, 1);
    await takeExit(world, limit.id, 'extra-minutes');
    await world.browser.navigate(tabId, FACEBOOK);

    world.clock.advance(4 * MINUTE);
    await world.browser.focusWindow(null);

    // The extra minutes follow the ten used before, so the time is one 14-minute stretch.
    expect(await world.storedIntervals()).toMatchObject([
      { startedAt: START, endedAt: START + 14 * MINUTE },
    ]);
  });

  it('are refused for a hard limit, which has no overrides', async () => {
    await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { mode: 'hard' });

    await expect(
      recordLimitOverride({ limitId: limit.id, day: '2026-01-15', kind: 'extra-minutes' }),
    ).rejects.toThrow(/hard/);
  });
});

describe('ignore for today', () => {
  it('stops enforcing only that limit, and only until local midnight', async () => {
    const world = await createTrackingWorld();
    const facebookLimit = await addSiteLimit('facebook.com', { allowanceMinutes: 10 });
    await addSiteLimit('youtube.com', { allowanceMinutes: 10 });
    await useUpAllowance(world, FACEBOOK, 10);
    await useUpAllowance(world, YOUTUBE, 10);
    await takeExit(world, facebookLimit.id, 'ignore-for-today');

    const { tabId } = await focusOnTab(world, FACEBOOK);
    world.clock.advance(60 * MINUTE);
    await world.fireHeartbeat();
    expect(world.browser.redirects()).toEqual([]);
    expect(await scheduledLimitAlarmTime()).toBeUndefined();

    await world.browser.navigate(tabId, YOUTUBE);
    await expectBlocked(world, 1);

    const midnight = limitDayBounds(world.clock.now(), 'UTC').end;
    world.clock.advance(midnight - world.clock.now());
    await world.browser.navigate(tabId, FACEBOOK);
    for (let minute = 0; minute < 10; minute++) {
      world.clock.advance(MINUTE);
      await world.fireHeartbeat();
    }
    await expectBlocked(world, 2);
  });
});

describe('overrides of previous days', () => {
  it('never raise or lift today and are discarded from the answer and from storage', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com', { allowanceMinutes: 10, extraMinutes: 5 });
    await recordLimitOverride({ limitId: limit.id, day: '2000-01-01', kind: 'ignore-for-today' });
    await recordLimitOverride({ limitId: limit.id, day: '2000-01-01', kind: 'extra-minutes' });
    await useUpAllowance(world, FACEBOOK, 10);

    await focusOnTab(world, FACEBOOK);

    await expectBlocked(world, 1);
    expect(await listOverridesOfDay(todayKeyOf(world))).toEqual([]);
    await vi.waitFor(async () => expect(await readLocalValue('limitOverrides')).toEqual([]));
  });

  it('are dropped when a new override is written', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com');
    await recordLimitOverride({ limitId: limit.id, day: '2000-01-01', kind: 'extra-minutes' });

    await takeExit(world, limit.id, 'extra-minutes');

    expect(await readLocalValue('limitOverrides')).toEqual([
      { limitId: limit.id, day: todayKeyOf(world), kind: 'extra-minutes' },
    ]);
  });
});

describe('the backup', () => {
  it('never carries overrides', async () => {
    const world = await createTrackingWorld();
    const limit = await addSiteLimit('facebook.com');
    await takeExit(world, limit.id, 'extra-minutes');
    await takeExit(world, limit.id, 'ignore-for-today');

    const document = await buildBackupDocument(createMemoryScreenTimeDatabase());
    const text = serializeBackupDocument(document);

    expect(document.limits).toHaveLength(1);
    expect(Object.keys(document)).not.toContain('limitOverrides');
    expect(text).not.toContain('ignore-for-today');
    expect(text).not.toContain('extra-minutes');
  });
});
