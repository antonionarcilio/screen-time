import { expect } from 'vitest';
import { queryRangeReport } from '@/storage/range-report-query';
import { buildBackupDocument, serializeBackupDocument } from '@/storage/backup-export';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { MINUTE, addSiteLimit } from '@/testing/limit-world';
import { SECOND, createTrackingWorld, focusOnTab } from '@/testing/tracking-world';
import { localDayOf } from '@/core/reporting/time-zone-days';

async function createObservingWorld() {
  const world = await createTrackingWorld(['facebook.com'], { timeZone: 'UTC' });
  await world.setMonitoringMode('all');
  return world;
}

async function observeReddit(world: Awaited<ReturnType<typeof createObservingWorld>>) {
  await focusOnTab(world, 'https://reddit.com/');
  world.clock.advance(20 * MINUTE);
  await world.browser.focusWindow(null);
  expect(await world.storedObservedBuckets()).not.toEqual([]);
}

// Seam 1: observed time must stay out of everything built for the monitored list.
describe('observed time stays out of reports, limits and the backup', () => {
  it('does not appear in the range report, only monitored time does', async () => {
    const world = await createObservingWorld();
    await observeReddit(world);
    await focusOnTab(world, 'https://facebook.com/');
    world.clock.advance(5 * MINUTE);
    await world.browser.focusWindow(null);

    const today = localDayOf(world.clock.now(), 'UTC');
    const report = await queryRangeReport({
      database: world.database,
      rules: await listMonitoringRules(),
      range: { firstDay: today, lastDay: today },
      timeZone: 'UTC',
      openInterval: null,
      nowMilliseconds: world.clock.now(),
    });

    expect(report.totalMilliseconds).toBe(5 * MINUTE);
    expect(report.sites.map((site) => site.displayName)).toEqual(['facebook.com']);
  });

  it('is never blocked or counted by a limit, and does not use up the monitored allowance', async () => {
    const world = await createObservingWorld();
    await addSiteLimit('facebook.com', { mode: 'hard', allowanceMinutes: 1 });
    await observeReddit(world);

    await focusOnTab(world, 'https://reddit.com/second-visit');
    world.clock.advance(5 * MINUTE);
    await world.browser.focusWindow(null);
    expect(world.browser.redirects()).toEqual([]);

    const { tabId } = await focusOnTab(world, 'https://facebook.com/');
    world.clock.advance(30 * SECOND);
    expect(world.browser.tabUrl(tabId)).toBe('https://facebook.com/');
    await world.browser.focusWindow(null);
    expect(await world.storedIntervals()).toMatchObject([{ hostname: 'facebook.com' }]);
  });

  it('reaches the exported backup only through the separate observed section', async () => {
    const world = await createObservingWorld();
    await observeReddit(world);

    const document = await buildBackupDocument(world.database);
    const { observed, ...everythingElse } = JSON.parse(serializeBackupDocument(document));

    expect(JSON.stringify(observed)).toContain('reddit.com');
    expect(document.intervals).toEqual([]);
    expect(JSON.stringify(everythingElse)).not.toContain('reddit.com');
  });
});
