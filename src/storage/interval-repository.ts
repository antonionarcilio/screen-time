import { isContinuation, isTooShortToStore } from '@/core/session-tracking/interval-noise';
import { intervalSchema, type Interval, type StoredInterval } from '@/schemas/interval';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import type { ScreenTimeDatabase } from './database';

/** The stored interval of the same hostname that starts last at or before `interval` starts. */
function findPreviousOfHostname(
  database: ScreenTimeDatabase,
  interval: Interval,
): Promise<StoredInterval | undefined> {
  return database.intervals
    .where('[hostname+startedAt]')
    .between([interval.hostname, 0], [interval.hostname, interval.startedAt], true, true)
    .last();
}

// Another site recorded between the two would be overlapped by a merge, so it blocks it.
async function hasOtherHostnameBetween(
  database: ScreenTimeDatabase,
  previous: StoredInterval,
  next: Interval,
): Promise<boolean> {
  const between = await database.intervals
    .where('startedAt')
    .between(previous.endedAt, next.startedAt, true, false)
    .and((interval) => interval.hostname !== next.hostname)
    .count();
  return between > 0;
}

async function findIntervalToExtend(
  database: ScreenTimeDatabase,
  interval: Interval,
): Promise<StoredInterval | undefined> {
  const previous = await findPreviousOfHostname(database, interval);
  if (!previous || !isContinuation(previous, interval)) return undefined;
  return (await hasOtherHostnameBetween(database, previous, interval)) ? undefined : previous;
}

/**
 * Stores one closed interval after validating it, so a bug upstream can never persist a URL-like
 * hostname or a negative duration. Then keeps storage free of noise: an interval under one second
 * is dropped, and one that continues the previous interval of the same hostname (a few seconds
 * apart, nothing else recorded in between) extends it instead of becoming a new row. The lookup
 * and the write share one transaction, so two intervals saved at nearly the same time cannot both
 * miss each other and stay split.
 *
 * @example await addInterval(database, { hostname: 'facebook.com', startedAt: 1_000, endedAt: 9_000 })
 */
export async function addInterval(database: ScreenTimeDatabase, interval: Interval): Promise<void> {
  const validInterval = parseOrThrow(intervalSchema, interval, 'interval to store');
  if (isTooShortToStore(validInterval)) return;
  await database.transaction('rw', database.intervals, async () => {
    const previous = await findIntervalToExtend(database, validInterval);
    if (!previous) {
      await database.intervals.add(validInterval as StoredInterval);
      return;
    }
    const endedAt = Math.max(previous.endedAt, validInterval.endedAt);
    await database.intervals.update(previous.id, { endedAt });
  });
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
