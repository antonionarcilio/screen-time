import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { seedBackupData } from '@/testing/seed-backup-data';
import { listMonitoringRules } from './monitoring-rule-repository';
import { deleteAllIntervals, deleteIntervalsOlderThan } from './interval-deletion';

const DAY = 86_400_000;
const NOW = 100 * DAY;

async function remainingEnds(database: ReturnType<typeof createMemoryScreenTimeDatabase>) {
  return (await database.intervals.toArray()).map(({ endedAt }) => endedAt).sort((a, b) => a - b);
}

function interval(startedAt: number, endedAt: number) {
  return { hostname: 'facebook.com', startedAt, endedAt };
}

describe('interval deletion', () => {
  it('deletes all intervals, reports the count and keeps rules', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);

    expect(await deleteAllIntervals(database)).toBe(2);

    expect(await database.intervals.count()).toBe(0);
    expect(await listMonitoringRules()).toHaveLength(1);
  });

  it('handles an empty database', async () => {
    const database = createMemoryScreenTimeDatabase();
    expect(await deleteAllIntervals(database)).toBe(0);
    expect(await deleteIntervalsOlderThan(database, 30, NOW)).toBe(0);
  });

  it('keeps an interval that ends exactly N days ago and deletes one that ended a moment before', async () => {
    const database = createMemoryScreenTimeDatabase();
    const cutoff = NOW - 30 * DAY;
    await database.intervals.bulkAdd([
      interval(cutoff - 5_000, cutoff - 1) as never,
      interval(cutoff - 5_000, cutoff) as never,
      interval(cutoff - 5_000, cutoff + 5_000) as never,
      interval(NOW - 1_000_000, NOW) as never,
    ]);

    expect(await deleteIntervalsOlderThan(database, 30, NOW)).toBe(1);

    expect(await remainingEnds(database)).toEqual([cutoff, cutoff + 5_000, NOW]);
  });

  it.each([0, -3, 1.5, Number.NaN])('rejects %s days naming the value', async (days) => {
    const database = createMemoryScreenTimeDatabase();
    await seedBackupData(database);

    await expect(deleteIntervalsOlderThan(database, days, NOW)).rejects.toThrow(
      `got ${JSON.stringify(days)}, expected a positive whole number of days`,
    );
    expect(await database.intervals.count()).toBe(2);
  });
});
