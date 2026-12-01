import type { ScreenTimeDatabase } from './database';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addInterval, listIntervalsInRange } from './interval-repository';

const interval = { hostname: 'facebook.com', startedAt: 1_000, endedAt: 5_000 };

describe('interval repository', () => {
  it('returns intervals overlapping the range, including ones crossing its edges', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, interval);
    await addInterval(database, { ...interval, startedAt: 20_000, endedAt: 28_000 });
    await addInterval(database, { ...interval, startedAt: 40_000, endedAt: 41_000 });

    const found = await listIntervalsInRange(database, 4_000, 24_000);

    expect(found.map(({ startedAt }) => startedAt)).toEqual([1_000, 20_000]);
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

describe('interval repository noise rules', () => {
  const stored = (database: ScreenTimeDatabase) => listIntervalsInRange(database, 0, 1_000_000);

  it('discards an interval shorter than one second and keeps one of exactly one second', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, { ...interval, startedAt: 1_000, endedAt: 1_999 });
    await addInterval(database, { ...interval, startedAt: 10_000, endedAt: 11_000 });

    expect(await stored(database)).toMatchObject([{ startedAt: 10_000, endedAt: 11_000 }]);
  });

  it('merges an interval that starts within the gap of the previous one of the same hostname', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, interval);
    await addInterval(database, { ...interval, startedAt: 10_000, endedAt: 20_000 });

    expect(await stored(database)).toMatchObject([{ startedAt: 1_000, endedAt: 20_000 }]);
  });

  it('does not merge beyond the gap or across hostnames', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, interval);
    await addInterval(database, { ...interval, startedAt: 10_001, endedAt: 20_000 });
    await addInterval(database, {
      ...interval,
      hostname: 'youtube.com',
      startedAt: 20_000,
      endedAt: 25_000,
    });

    expect(await stored(database)).toHaveLength(3);
  });

  it('does not merge over another hostname recorded in between', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, interval);
    await addInterval(database, {
      ...interval,
      hostname: 'youtube.com',
      startedAt: 5_000,
      endedAt: 7_000,
    });
    await addInterval(database, { ...interval, startedAt: 7_000, endedAt: 12_000 });

    expect((await stored(database)).map(({ hostname }) => hostname)).toEqual([
      'facebook.com',
      'youtube.com',
      'facebook.com',
    ]);
  });

  it('merges atomically when two adjacent intervals are saved at the same time', async () => {
    const database = createMemoryScreenTimeDatabase();
    await Promise.all([
      addInterval(database, interval),
      addInterval(database, { ...interval, startedAt: 6_000, endedAt: 9_000 }),
    ]);

    expect(await stored(database)).toMatchObject([{ startedAt: 1_000, endedAt: 9_000 }]);
  });

  it('leaves the previous interval untouched when the merge write fails', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, interval);
    vi.spyOn(database.intervals, 'update').mockRejectedValueOnce(new Error('disk full'));

    await expect(
      addInterval(database, { ...interval, startedAt: 6_000, endedAt: 9_000 }),
    ).rejects.toThrow('disk full');

    expect(await stored(database)).toMatchObject([{ startedAt: 1_000, endedAt: 5_000 }]);
  });
});
