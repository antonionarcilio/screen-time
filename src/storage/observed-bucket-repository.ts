import { splitSpanIntoBuckets, type ObservedSpan } from '@/core/observation/observed-buckets';
import {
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
 * Observed hostnames with their total over everything retained, largest first. Reading a total
 * only: the buckets themselves (hours, days) are not exposed to the UI.
 *
 * @example const totals = await listObservedTotals(database)
 */
export async function listObservedTotals(
  database: ScreenTimeDatabase,
): Promise<ObservedHostnameTotal[]> {
  return totalObservedByHostname(await database.observedBuckets.toArray());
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
