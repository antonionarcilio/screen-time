import { intervalSchema, type Interval, type StoredInterval } from '@/schemas/interval';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import type { ScreenTimeDatabase } from './database';

/**
 * Stores one closed interval after validating it, so a bug upstream can never persist a URL-like
 * hostname or a negative duration.
 *
 * @example await addInterval(database, { hostname: 'facebook.com', startedAt: 1_000, endedAt: 9_000 })
 */
export async function addInterval(database: ScreenTimeDatabase, interval: Interval): Promise<void> {
  const validInterval = parseOrThrow(intervalSchema, interval, 'interval to store');
  await database.intervals.add(validInterval as StoredInterval);
}

/**
 * Intervals that overlap `[from, to)` (epoch milliseconds, UTC). Overlap rather than "starts
 * inside" so an interval crossing the range edge is returned and reports can clip it at midnight.
 *
 * @example await listIntervalsInRange(database, startOfDayUtc, endOfDayUtc)
 */
export async function listIntervalsInRange(
  database: ScreenTimeDatabase,
  from: number,
  to: number,
): Promise<StoredInterval[]> {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from > to) {
    throw new Error(
      `Invalid interval range: got from ${from} and to ${to}, expected integer epoch milliseconds with from <= to`,
    );
  }
  return database.intervals
    .where('startedAt')
    .below(to)
    .and((interval) => interval.endedAt > from)
    .toArray();
}
