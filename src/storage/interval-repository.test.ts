import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addInterval, listIntervalsInRange } from './interval-repository';

const interval = { hostname: 'facebook.com', startedAt: 1_000, endedAt: 5_000 };

describe('interval repository', () => {
  it('returns intervals overlapping the range, including ones crossing its edges', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, interval);
    await addInterval(database, { ...interval, startedAt: 5_000, endedAt: 8_000 });
    await addInterval(database, { ...interval, startedAt: 9_000, endedAt: 9_500 });

    const found = await listIntervalsInRange(database, 4_000, 6_000);

    expect(found.map(({ startedAt }) => startedAt)).toEqual([1_000, 5_000]);
  });

  it('rejects a URL-like hostname and a non-positive duration naming the value', async () => {
    const database = createMemoryScreenTimeDatabase();
    await expect(
      addInterval(database, { ...interval, hostname: 'https://facebook.com/x?y=1' }),
    ).rejects.toThrow('got "https://facebook.com/x?y=1"');
    await expect(addInterval(database, { ...interval, endedAt: 1_000 })).rejects.toThrow(
      'got start 1000 and end 1000',
    );
    expect(await listIntervalsInRange(database, 0, 10_000)).toEqual([]);
  });

  it('rejects an invalid range naming both bounds', async () => {
    await expect(listIntervalsInRange(createMemoryScreenTimeDatabase(), 5, 1)).rejects.toThrow(
      'got from 5 and to 1',
    );
  });
});
