import { addInterval } from './interval-repository';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { totalMonitoredMilliseconds } from './monitored-period-total';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe('total monitored time over a period', () => {
  it('counts only the part of an interval that falls inside the local days', async () => {
    const database = createMemoryScreenTimeDatabase();
    // 23:30 to 00:30 UTC across midnight: 30 minutes on each day.
    const start = Date.UTC(2026, 2, 8, 23, 30);
    await addInterval(database, { hostname: 'a.com', startedAt: start, endedAt: start + HOUR });
    const total = await totalMonitoredMilliseconds(
      database,
      { firstDay: '2026-03-09', lastDay: '2026-03-09' },
      'UTC',
    );
    expect(total).toBe(30 * MINUTE);
  });

  it('counts everything stored when there is no range', async () => {
    const database = createMemoryScreenTimeDatabase();
    const first = Date.UTC(2026, 0, 1, 10);
    const second = Date.UTC(2026, 2, 1, 10);
    await addInterval(database, { hostname: 'a.com', startedAt: first, endedAt: first + HOUR });
    await addInterval(database, {
      hostname: 'b.com',
      startedAt: second,
      endedAt: second + 2 * HOUR,
    });
    expect(await totalMonitoredMilliseconds(database, undefined, 'UTC')).toBe(3 * HOUR);
  });
});
