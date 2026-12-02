import { hostnameMatchesPattern } from '@/core/monitoring-rules/matching';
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
