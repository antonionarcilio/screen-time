import { expect } from 'vitest';
import { suggestDisplayName } from '@/core/display-name-suggestion/suggest-display-name';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { SECOND, START, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';

// Seam 1: the same repository call the Discover "Monitor" action makes, then simulated visits.
describe('monitoring a discovered site', () => {
  it('starts tracking it as an interval from then on and leaves the old buckets alone', async () => {
    const world = await createTrackingWorld(['facebook.com'], { timeZone: 'UTC' });
    await world.setMonitoringMode('all');
    const { windowId } = await focusOnTab(world, 'https://reddit.com/r/all');
    world.clock.advance(60 * SECOND);
    await world.browser.focusWindow(null);
    const bucketsBefore = await world.storedObservedBuckets();
    expect(bucketsBefore).toMatchObject([{ hostname: 'reddit.com', milliseconds: 60 * SECOND }]);

    await addMonitoringRule({
      hostnamePattern: 'reddit.com',
      displayName: suggestDisplayName('reddit.com'),
      enabled: true,
    });
    world.clock.advance(5 * SECOND);
    const visitStart = START + 65 * SECOND;
    await world.browser.focusWindow(windowId);
    world.clock.advance(30 * SECOND);
    await world.browser.focusWindow(null);

    expect(await world.storedIntervals()).toMatchObject([
      { hostname: 'reddit.com', startedAt: visitStart, endedAt: visitStart + 30 * SECOND },
    ]);
    expect(await world.storedObservedBuckets()).toEqual(bucketsBefore);
    expect((await listMonitoringRules()).map((rule) => rule.displayName)).toContain('Reddit');
  });

  it('switches the tab already in focus to monitored without waiting for a new visit', async () => {
    const world = await createTrackingWorld(['facebook.com'], { timeZone: 'UTC' });
    await world.setMonitoringMode('all');
    await focusOnTab(world, 'https://reddit.com/');
    world.clock.advance(20 * SECOND);

    await addMonitoringRule({
      hostnamePattern: 'reddit.com',
      displayName: 'Reddit',
      enabled: true,
    });
    world.clock.advance(40 * SECOND);
    await world.browser.focusWindow(null);

    const intervals = await world.storedIntervals();
    expect(intervals).toHaveLength(1);
    expect(intervals[0]).toMatchObject({ hostname: 'reddit.com', endedAt: START + 60 * SECOND });
    const observed = (await world.storedObservedBuckets()).reduce(
      (sum, bucket) => sum + bucket.milliseconds,
      0,
    );
    expect(observed + intervalMilliseconds(intervals)).toBe(60 * SECOND);
  });
});

function intervalMilliseconds(intervals: { startedAt: number; endedAt: number }[]): number {
  return intervals.reduce((sum, interval) => sum + interval.endedAt - interval.startedAt, 0);
}
