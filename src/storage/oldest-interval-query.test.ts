import { selectableWeeks } from '@/core/reporting/week-selection';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { deleteAllIntervals } from './interval-deletion';
import { addInterval } from './interval-repository';
import { queryOldestIntervalStart } from './oldest-interval-query';

const SAO_PAULO = 'America/Sao_Paulo';
// Wednesday 2026-03-18 12:00 in Sao Paulo.
const now = Date.UTC(2026, 2, 18, 15, 0);

async function earliestWeek(database: ReturnType<typeof createMemoryScreenTimeDatabase>) {
  const oldestStartedAt = await queryOldestIntervalStart(database);
  return selectableWeeks({ oldestStartedAt, nowMilliseconds: now, timeZone: SAO_PAULO }).earliest;
}

describe('earliest selectable week', () => {
  it('is the current week when nothing is recorded', async () => {
    const database = createMemoryScreenTimeDatabase();

    expect(await queryOldestIntervalStart(database)).toBeNull();
    expect(await earliestWeek(database)).toBe('2026-03-15');
  });

  it('is the week of the oldest interval, whatever order they were stored in', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, { hostname: 'x.com', startedAt: now - 60_000, endedAt: now });
    const oldest = Date.UTC(2026, 1, 25, 15, 0); // Wednesday 2026-02-25 12:00 local
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: oldest,
      endedAt: oldest + 60_000,
    });

    expect(await queryOldestIntervalStart(database)).toBe(oldest);
    expect(await earliestWeek(database)).toBe('2026-02-22');
  });

  it('puts an interval started late on a Saturday night local time in that Saturday week', async () => {
    const database = createMemoryScreenTimeDatabase();
    // 01:30 UTC on Sunday 2026-03-08 is Saturday 22:30 in Sao Paulo: the week of 2026-03-01.
    const started = Date.UTC(2026, 2, 8, 1, 30);
    await addInterval(database, {
      hostname: 'x.com',
      startedAt: started,
      endedAt: started + 60_000,
    });

    expect(await earliestWeek(database)).toBe('2026-03-01');
  });

  it('moves forward when the oldest history is deleted', async () => {
    const database = createMemoryScreenTimeDatabase();
    await addInterval(database, { hostname: 'x.com', startedAt: now - 3_600_000, endedAt: now });
    await deleteAllIntervals(database);

    expect(await queryOldestIntervalStart(database)).toBeNull();
  });
});
