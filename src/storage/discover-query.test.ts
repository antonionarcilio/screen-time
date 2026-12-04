import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addInterval } from './interval-repository';
import { addObservedSpan } from './observed-bucket-repository';
import { queryDiscover } from './discover-query';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const WEDNESDAY_NOON = Date.UTC(2026, 2, 11, 12);
const DAY = 24 * HOUR;

type TestDatabase = ReturnType<typeof createMemoryScreenTimeDatabase>;

function observe(database: TestDatabase, hostname: string, daysAgo: number, minutes: number) {
  const startedAt = WEDNESDAY_NOON - daysAgo * DAY;
  return addObservedSpan(
    database,
    { hostname, startedAt, endedAt: startedAt + minutes * MINUTE },
    'UTC',
  );
}

function query(database: TestDatabase, period: 'thisWeek' | 'retained' | 'last7days') {
  return queryDiscover({ database, period, nowMilliseconds: WEDNESDAY_NOON, timeZone: 'UTC' });
}

// Seam 1: observed buckets and intervals in, the Discover view (rows, sparkline, figures) out.
describe('Discover query', () => {
  it('lists the sites of the period with their weekly series, largest first', async () => {
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'big.com', 1, 60);
    await observe(database, 'big.com', 8, 30);
    await observe(database, 'small.com', 0, 10);
    const view = await query(database, 'thisWeek');
    expect(view.sites.map((site) => [site.hostname, site.milliseconds])).toEqual([
      ['big.com', 60 * MINUTE],
      ['small.com', 10 * MINUTE],
    ]);
    expect(view.sites[0]?.variation.delta).toEqual({ kind: 'up', percent: 100 });
    expect(view.sites[1]?.variation.delta).toEqual({ kind: 'new' });
  });

  it('draws the weekly series of a site even when the period is everything retained', async () => {
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'a.com', 22, 40);
    const view = await query(database, 'retained');
    expect(view.sites[0]?.variation.bars.map((bar) => bar.heightRatio)).toEqual([1, 0, 0, 0]);
  });

  it('shares the total with the monitored time and compares with the previous period', async () => {
    const database = createMemoryScreenTimeDatabase();
    const monitoredStart = WEDNESDAY_NOON - DAY;
    await addInterval(database, {
      hostname: 'watched.com',
      startedAt: monitoredStart,
      endedAt: monitoredStart + 90 * MINUTE,
    });
    await observe(database, 'a.com', 0, 10);
    await observe(database, 'a.com', 7, 5);
    const { summary } = await query(database, 'thisWeek');
    expect(summary.outsideMilliseconds).toBe(10 * MINUTE);
    expect(summary.sharePercent).toBe(10);
    expect(summary.change).toEqual({
      delta: { kind: 'up', percent: 100 },
      previousMilliseconds: 5 * MINUTE,
    });
  });

  it('has no change figure for everything retained', async () => {
    const database = createMemoryScreenTimeDatabase();
    await observe(database, 'a.com', 0, 10);
    expect((await query(database, 'retained')).summary.change).toBeUndefined();
  });
});
