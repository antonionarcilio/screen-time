import { hostnameMatchesPattern } from '@/core/monitoring-rules/matching';
import { splitSpanIntoBuckets, type ObservedSpan } from '@/core/observation/observed-buckets';
import type { ObservedDayRange } from '@/core/observation/observed-period';
import {
  sumObservedMilliseconds,
  totalObservedByHostname,
  type ObservedHostnameTotal,
} from '@/core/observation/observed-totals';
import { observedBucketSchema, type ObservedBucket } from '@/schemas/observed-bucket';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import type { ScreenTimeDatabase } from './database';

/**
 * Adds the time of an observed span to its buckets, split at every local hour and midnight of
 * `timeZone` (the zone at recording time: a later zone change does not rewrite stored buckets).
 * Every piece is validated first, then all are added in ONE transaction, so a span is either fully
 * counted or not at all, and two writers adding to the same bucket cannot lose an update.
 *
 * @example await addObservedSpan(database, { hostname: 'reddit.com', startedAt, endedAt }, 'America/Sao_Paulo')
 */
export async function addObservedSpan(
  database: ScreenTimeDatabase,
  span: ObservedSpan,
  timeZone: string,
): Promise<void> {
  const increments = splitSpanIntoBuckets(span, timeZone).map((increment) =>
    parseOrThrow(observedBucketSchema, increment, 'observed bucket to store'),
  );
  await database.transaction('rw', database.observedBuckets, async () => {
    for (const increment of increments) await addToBucket(database, increment);
  });
}

async function addToBucket(database: ScreenTimeDatabase, increment: ObservedBucket) {
  const { day, hour, hostname } = increment;
  const existing = await database.observedBuckets.get([day, hour, hostname]);
  const milliseconds = (existing?.milliseconds ?? 0) + increment.milliseconds;
  await database.observedBuckets.put({ day, hour, hostname, milliseconds });
}

/**
 * Observed hostnames with their total, largest first. Without a range it covers everything
 * retained; with one it covers only the buckets whose local `day` falls in it, inclusive, read
 * through the `day` index. Reading a total only: hours and days are not exposed to the UI.
 *
 * @example const lastWeek = await listObservedTotals(database, { firstDay: '2026-01-09', lastDay: '2026-01-15' })
 */
export async function listObservedTotals(
  database: ScreenTimeDatabase,
  range?: ObservedDayRange,
): Promise<ObservedHostnameTotal[]> {
  const buckets =
    range === undefined
      ? database.observedBuckets.toArray()
      : database.observedBuckets
          .where('day')
          .between(range.firstDay, range.lastDay, true, true)
          .toArray();
  return totalObservedByHostname(await buckets);
}

/**
 * Total observed time over the buckets whose local day falls in the range (inclusive), across all
 * hostnames. Observed buckets are flushed when a session closes, so the interval still in progress
 * is not included: a small, accepted lag.
 *
 * @example const outside = await totalObservedMilliseconds(database, { firstDay: '2026-01-09', lastDay: '2026-01-15' })
 */
export async function totalObservedMilliseconds(
  database: ScreenTimeDatabase,
  range: ObservedDayRange,
): Promise<number> {
  return sumObservedMilliseconds(await listObservedTotals(database, range));
}

/**
 * Deletes every bucket of a hostname and of its subdomains (the same coverage an exclusion has),
 * in one transaction, and returns how many buckets went. Used by "Exclude" in Discover so
 * excluding a site really removes what was recorded for it.
 *
 * @example await deleteObservedBucketsOfHostname(database, 'reddit.com') // also m.reddit.com
 */
export function deleteObservedBucketsOfHostname(
  database: ScreenTimeDatabase,
  normalizedHostname: string,
): Promise<number> {
  return database.transaction('rw', database.observedBuckets, () =>
    database.observedBuckets
      .filter((bucket) => hostnameMatchesPattern(bucket.hostname, normalizedHostname))
      .delete(),
  );
}

/**
 * Deletes every bucket whose local day is BEFORE `oldestRetainedDay` (that day is kept), in one
 * transaction. Day keys are zero-padded, so string order is chronological. Returns how many
 * buckets were deleted. Monitored intervals are another table and are never touched.
 *
 * @example await deleteObservedBucketsBefore(database, oldestRetainedDay(now, zone, 90))
 */
export async function deleteObservedBucketsBefore(
  database: ScreenTimeDatabase,
  oldestRetainedDay: string,
): Promise<number> {
  return database.transaction('rw', database.observedBuckets, () =>
    database.observedBuckets.where('day').below(oldestRetainedDay).delete(),
  );
}

/**
 * Clears the whole observed table (the "delete all observed data" action). Returns how many
 * buckets were deleted.
 *
 * @example const count = await deleteAllObservedBuckets(database)
 */
export async function deleteAllObservedBuckets(database: ScreenTimeDatabase): Promise<number> {
  return database.transaction('rw', database.observedBuckets, async () => {
    const count = await database.observedBuckets.count();
    await database.observedBuckets.clear();
    return count;
  });
}
