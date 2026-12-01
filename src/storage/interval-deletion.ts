import { parseOrThrow } from '@/schemas/parse-or-throw';
import { retentionDaysSchema } from '@/schemas/retention-days';
import type { ScreenTimeDatabase } from './database';

const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Deletes every recorded interval and returns how many there were. Rules, categories and
 * settings are not touched.
 *
 * @example const deleted = await deleteAllIntervals(database)
 */
export async function deleteAllIntervals(database: ScreenTimeDatabase): Promise<number> {
  return database.transaction('rw', database.intervals, async () => {
    const count = await database.intervals.count();
    await database.intervals.clear();
    return count;
  });
}

/**
 * Deletes intervals older than `days` days before `now` and returns how many. "Older" means the
 * interval ENDED before the cutoff (`now - days`): one that ends exactly at the cutoff is exactly
 * N days old, not older, so it stays, and one that straddles the cutoff stays whole instead of
 * being cut in two. `now` is a parameter so the boundary is testable without the wall clock.
 *
 * @example await deleteIntervalsOlderThan(database, 90, Date.now())
 */
export async function deleteIntervalsOlderThan(
  database: ScreenTimeDatabase,
  days: number,
  now: number,
): Promise<number> {
  const validDays = parseOrThrow(retentionDaysSchema, days, 'retention');
  const cutoff = now - validDays * MILLISECONDS_PER_DAY;
  // startedAt is indexed and an interval ending before the cutoff also started before it.
  return database.intervals
    .where('startedAt')
    .below(cutoff)
    .and((interval) => interval.endedAt < cutoff)
    .delete();
}
