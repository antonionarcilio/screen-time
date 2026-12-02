import { addInterval } from '@/storage/interval-repository';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addObservedSpan, totalObservedMilliseconds } from './observed-bucket-repository';
import { queryRangeReport } from './range-report-query';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const SAO_PAULO = 'America/Sao_Paulo';
const TOKYO = 'Asia/Tokyo';
const DAY = { firstDay: '2026-03-15', lastDay: '2026-03-15' };

// Seam 1: observed buckets in, the "outside your list" total out.
describe('total observed time over a range', () => {
  it('is zero when nothing was observed', async () => {
    const database = createMemoryScreenTimeDatabase();
    expect(await totalObservedMilliseconds(database, DAY)).toBe(0);
  });

  it('sums every hostname inside the range and nothing outside it', async () => {
    const database = createMemoryScreenTimeDatabase();
    const noon = Date.UTC(2026, 2, 15, 15);
    await addObservedSpan(
      database,
      { hostname: 'a.com', startedAt: noon, endedAt: noon + HOUR },
      SAO_PAULO,
    );
    await addObservedSpan(
      database,
      { hostname: 'b.com', startedAt: noon, endedAt: noon + 30 * MINUTE },
      SAO_PAULO,
    );
    const nextDay = noon + 24 * HOUR;
    await addObservedSpan(
      database,
      { hostname: 'a.com', startedAt: nextDay, endedAt: nextDay + HOUR },
      SAO_PAULO,
    );
    expect(await totalObservedMilliseconds(database, DAY)).toBe(90 * MINUTE);
  });

  it('follows the local day of the zone the time was recorded in (Sao Paulo)', async () => {
    const database = createMemoryScreenTimeDatabase();
    // 23:30 to 00:30 local crosses midnight: 30 minutes on each side.
    const start = Date.UTC(2026, 2, 16, 2, 30);
    await addObservedSpan(
      database,
      { hostname: 'a.com', startedAt: start, endedAt: start + HOUR },
      SAO_PAULO,
    );
    expect(await totalObservedMilliseconds(database, DAY)).toBe(30 * MINUTE);
  });

  it('follows the local day of the zone the time was recorded in (Tokyo)', async () => {
    const database = createMemoryScreenTimeDatabase();
    // 23:30 to 00:30 in Tokyo (UTC+9) is 14:30 to 15:30 UTC on 2026-03-15.
    const start = Date.UTC(2026, 2, 15, 14, 30);
    await addObservedSpan(
      database,
      { hostname: 'a.com', startedAt: start, endedAt: start + HOUR },
      TOKYO,
    );
    expect(await totalObservedMilliseconds(database, DAY)).toBe(30 * MINUTE);
  });

  it('does not change any monitored report number', async () => {
    const database = createMemoryScreenTimeDatabase();
    const start = Date.UTC(2026, 2, 15, 15);
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: start,
      endedAt: start + HOUR,
    });
    const query = {
      database,
      rules: [],
      range: DAY,
      timeZone: SAO_PAULO,
      openInterval: null,
      nowMilliseconds: start + 2 * HOUR,
    };
    const without = await queryRangeReport(query);
    await addObservedSpan(
      database,
      { hostname: 'reddit.com', startedAt: start, endedAt: start + HOUR },
      SAO_PAULO,
    );
    expect(await queryRangeReport(query)).toEqual(without);
  });
});
