import { expect, vi } from 'vitest';
import { addExcludedHostname, removeExcludedHostname } from '@/storage/exclusion-list-repository';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { SECOND, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';

async function createObservingWorld() {
  const world = await createTrackingWorld(['facebook.com'], { timeZone: 'UTC' });
  await world.setMonitoringMode('all');
  return world;
}

async function waitForObservedHostname(hostname: string | null) {
  await vi.waitFor(async () => {
    const { focusedTab } = await loadTrackingState();
    expect(focusedTab?.observedHostname ?? null).toBe(hostname);
  });
}

// Seam 1: simulated browser events and the exclusion list in, stored buckets out.
describe('excluded sites', () => {
  it('never records or observes an excluded site, nor its subdomains', async () => {
    const world = await createObservingWorld();
    await addExcludedHostname('bank.com');
    for (const url of ['https://bank.com/', 'https://login.www.bank.com/a?q=1']) {
      await focusOnTab(world, url);
      world.clock.advance(60 * SECOND);
      await world.browser.focusWindow(null);
    }
    expect(await loadTrackingState()).toMatchObject({ openObservedSession: null });
    expect(await world.storedObservedBuckets()).toEqual([]);
    expect(await world.storedIntervals()).toEqual([]);
  });

  it('stops recording when the site in focus is added to the list', async () => {
    const world = await createObservingWorld();
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(30 * SECOND);

    await addExcludedHostname('reddit.com');
    await waitForObservedHostname(null);
    world.clock.advance(60 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedObservedBuckets()).toEqual([]);
  });

  it('resumes observing after the site is removed from the list', async () => {
    const world = await createObservingWorld();
    await addExcludedHostname('reddit.com');
    await focusOnTab(world, 'https://reddit.com/');
    await waitForObservedHostname(null);

    await removeExcludedHostname('reddit.com');
    await waitForObservedHostname('reddit.com');
    world.clock.advance(45 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedObservedBuckets()).toMatchObject([{ milliseconds: 45 * SECOND }]);
  });

  it('leaves monitored rules, other sites and automatic skips as they were', async () => {
    const world = await createObservingWorld();
    await addExcludedHostname('bank.com');
    await focusOnTab(world, 'https://facebook.com/');
    world.clock.advance(10 * SECOND);
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(20 * SECOND);
    await focusOnTab(world, 'http://localhost:3000/');
    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([{ hostname: 'facebook.com' }]);
    expect(await world.storedObservedBuckets()).toMatchObject([
      { hostname: 'reddit.com', milliseconds: 20 * SECOND },
    ]);
  });
});
