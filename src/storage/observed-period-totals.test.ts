import { resolveObservedDayRange } from '@/core/observation/observed-period';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addObservedSpan, listObservedTotals } from './observed-bucket-repository';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
// 2026-01-15 12:00 UTC.
const NOW = Date.UTC(2026, 0, 15, 12);

async function seed(database: ReturnType<typeof createMemoryScreenTimeDatabase>, timeZone: string) {
  const record = (hostname: string, daysAgo: number, minutes: number) =>
    addObservedSpan(
      database,
      { hostname, startedAt: NOW - daysAgo * DAY, endedAt: NOW - daysAgo * DAY + minutes * MINUTE },
      timeZone,
    );
  await record('today.com', 0, 10);
  await record('week.com', 6, 20);
  await record('month.com', 29, 30);
  await record('old.com', 60, 40);
}

async function totalsFor(
  database: ReturnType<typeof createMemoryScreenTimeDatabase>,
  period: 'last7days' | 'last30days' | 'retained',
  timeZone: string,
  now = NOW,
) {
  const range = resolveObservedDayRange(period, now, timeZone);
  return (await listObservedTotals(database, range)).map((total) => total.hostname);
}

// Seam 1: stored buckets in, period totals out, with the day boundary of the user's zone.
describe('observed totals over a period', () => {
  it('limits the totals to the N local days ending today and orders largest first', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seed(database, 'UTC');

    expect(await totalsFor(database, 'last7days', 'UTC')).toEqual(['week.com', 'today.com']);
    expect(await totalsFor(database, 'last30days', 'UTC')).toEqual([
      'month.com',
      'week.com',
      'today.com',
    ]);
    expect(await totalsFor(database, 'retained', 'UTC')).toEqual([
      'old.com',
      'month.com',
      'week.com',
      'today.com',
    ]);
  });

  it('includes the first day of the window and excludes the day before it', async () => {
    const database = createMemoryScreenTimeDatabase();
    await seed(database, 'UTC');
    await addObservedSpan(
      database,
      { hostname: 'edge.com', startedAt: NOW - 7 * DAY, endedAt: NOW - 7 * DAY + MINUTE },
      'UTC',
    );

    expect(await totalsFor(database, 'last7days', 'UTC')).not.toContain('edge.com');
    expect(await totalsFor(database, 'last30days', 'UTC')).toContain('edge.com');
  });

  it('draws the boundary at local midnight in two time zones', async () => {
    // 2026-01-15 02:00 UTC is still the 14th in Sao Paulo and already the 15th in Tokyo.
    const earlyMorning = Date.UTC(2026, 0, 15, 2);
    for (const [timeZone, expectedFirstDay] of [
      ['America/Sao_Paulo', '2026-01-08'],
      ['Asia/Tokyo', '2026-01-09'],
    ] as const) {
      const database = createMemoryScreenTimeDatabase();
      await addObservedSpan(
        database,
        {
          hostname: 'boundary.com',
          startedAt: earlyMorning - 6 * DAY,
          endedAt: earlyMorning - 6 * DAY + MINUTE,
        },
        timeZone,
      );
      const range = resolveObservedDayRange('last7days', earlyMorning, timeZone);
      expect(range?.firstDay).toBe(expectedFirstDay);
      const listed = await listObservedTotals(database, range);
      expect(listed.map((total) => total.hostname)).toEqual(['boundary.com']);
    }
  });

  it('counts a bucket of today from a span recorded around local midnight', async () => {
    const database = createMemoryScreenTimeDatabase();
    // 23:50 to 00:10 in Sao Paulo (02:50 to 03:10 UTC): 10 minutes yesterday, 10 minutes today.
    const startedAt = Date.UTC(2026, 0, 15, 2, 50);
    await addObservedSpan(
      database,
      { hostname: 'late.com', startedAt, endedAt: startedAt + 20 * MINUTE },
      'America/Sao_Paulo',
    );
    const now = Date.UTC(2026, 0, 15, 12);
    const today = await listObservedTotals(database, {
      firstDay: '2026-01-15',
      lastDay: '2026-01-15',
    });

    expect(today).toEqual([{ hostname: 'late.com', milliseconds: 10 * MINUTE }]);
    expect(await totalsFor(database, 'last7days', 'America/Sao_Paulo', now)).toEqual(['late.com']);
  });
});
