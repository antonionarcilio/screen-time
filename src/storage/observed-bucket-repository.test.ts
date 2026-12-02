import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import {
  addObservedSpan,
  deleteObservedBucketsOfHostname,
  listObservedTotals,
} from './observed-bucket-repository';

const NINE_FIFTY = Date.UTC(2026, 0, 15, 9, 50);
const MINUTE = 60_000;

describe('observed bucket repository', () => {
  it('adds milliseconds to an existing bucket instead of replacing it', async () => {
    const database = createMemoryScreenTimeDatabase();
    const span = {
      hostname: 'reddit.com',
      startedAt: NINE_FIFTY,
      endedAt: NINE_FIFTY + 2 * MINUTE,
    };

    await addObservedSpan(database, span, 'UTC');
    await addObservedSpan(database, span, 'UTC');

    expect(await database.observedBuckets.toArray()).toEqual([
      { day: '2026-01-15', hour: 9, hostname: 'reddit.com', milliseconds: 4 * MINUTE },
    ]);
  });

  it('adds concurrent spans of one bucket without losing any', async () => {
    const database = createMemoryScreenTimeDatabase();
    const span = { hostname: 'reddit.com', startedAt: NINE_FIFTY, endedAt: NINE_FIFTY + MINUTE };

    await Promise.all(Array.from({ length: 5 }, () => addObservedSpan(database, span, 'UTC')));

    expect((await database.observedBuckets.toArray())[0]).toMatchObject({
      milliseconds: 5 * MINUTE,
    });
  });

  it('rejects an invalid hostname naming it and the expected shape', async () => {
    const database = createMemoryScreenTimeDatabase();
    const span = {
      hostname: 'https://reddit.com/x',
      startedAt: NINE_FIFTY,
      endedAt: NINE_FIFTY + MINUTE,
    };

    await expect(addObservedSpan(database, span, 'UTC')).rejects.toThrow(
      /Invalid interval hostname: got "https:\/\/reddit.com\/x", expected a normalized hostname/,
    );
    expect(await database.observedBuckets.count()).toBe(0);
  });

  it('lists totals per hostname over every day, largest first', async () => {
    const database = createMemoryScreenTimeDatabase();
    const day = 24 * 60 * MINUTE;
    await addObservedSpan(
      database,
      { hostname: 'a.com', startedAt: NINE_FIFTY, endedAt: NINE_FIFTY + MINUTE },
      'UTC',
    );
    await addObservedSpan(
      database,
      { hostname: 'b.com', startedAt: NINE_FIFTY, endedAt: NINE_FIFTY + 3 * MINUTE },
      'UTC',
    );
    await addObservedSpan(
      database,
      { hostname: 'a.com', startedAt: NINE_FIFTY + day, endedAt: NINE_FIFTY + day + 4 * MINUTE },
      'UTC',
    );

    expect(await listObservedTotals(database)).toEqual([
      { hostname: 'a.com', milliseconds: 5 * MINUTE },
      { hostname: 'b.com', milliseconds: 3 * MINUTE },
    ]);
  });

  it('deletes only the buckets of the hostname and its subdomains', async () => {
    const database = createMemoryScreenTimeDatabase();
    for (const hostname of ['reddit.com', 'old.reddit.com', 'notreddit.com', 'other.com']) {
      await addObservedSpan(
        database,
        { hostname, startedAt: NINE_FIFTY, endedAt: NINE_FIFTY + MINUTE },
        'UTC',
      );
    }
    await addObservedSpan(
      database,
      {
        hostname: 'reddit.com',
        startedAt: NINE_FIFTY + 3_600_000,
        endedAt: NINE_FIFTY + 3_660_000,
      },
      'UTC',
    );

    expect(await deleteObservedBucketsOfHostname(database, 'reddit.com')).toBe(3);

    const remaining = await database.observedBuckets.toArray();
    expect(remaining.map((bucket) => bucket.hostname).sort()).toEqual([
      'notreddit.com',
      'other.com',
    ]);
  });
});
