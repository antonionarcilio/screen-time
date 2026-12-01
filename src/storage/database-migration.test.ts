import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { DATABASE_NAME, ScreenTimeDatabase } from './database';
import { addObservedSpan } from './observed-bucket-repository';

describe('database schema upgrade', () => {
  it('keeps the intervals of a version 1 database and adds the observed buckets', async () => {
    const indexedDB = new IDBFactory();
    const legacy = new Dexie(DATABASE_NAME, { indexedDB, IDBKeyRange });
    legacy.version(1).stores({ intervals: '++id, startedAt, hostname, [hostname+startedAt]' });
    await legacy.table('intervals').add({ hostname: 'facebook.com', startedAt: 1, endedAt: 9_000 });
    legacy.close();

    const upgraded = new ScreenTimeDatabase({ indexedDB, IDBKeyRange });
    await addObservedSpan(
      upgraded,
      { hostname: 'reddit.com', startedAt: 0, endedAt: 5_000 },
      'UTC',
    );

    expect(await upgraded.intervals.toArray()).toMatchObject([{ hostname: 'facebook.com' }]);
    expect(await upgraded.observedBuckets.toArray()).toMatchObject([
      { hostname: 'reddit.com', milliseconds: 5_000 },
    ]);
  });
});
