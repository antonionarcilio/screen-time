import { isHostnameExcluded } from '@/core/session-tracking/tracking-tier';
import type { ObservedSpan } from '@/core/observation/observed-buckets';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listExcludedHostnames } from '@/storage/exclusion-list-repository';
import { addObservedSpan } from '@/storage/observed-bucket-repository';

export interface ObservedRecordingDependencies {
  database: ScreenTimeDatabase;
  /** The time zone whose local days and hours key the buckets; tests inject one. */
  readTimeZone?: () => string;
}

/**
 * Adds a closed observed span to the buckets (nothing when there is none), reading the time zone
 * at this moment: the bucket day and hour are the local ones at recording time.
 *
 * A span of a hostname that is excluded by now is dropped, not flushed: closing the session that
 * was open when the user excluded the site would otherwise bring back a trace that the exclusion
 * (and the Discover "Exclude" deletion) promised to remove (#30). The list is read here, fresh,
 * so the orphan recovery at worker start is covered too.
 *
 * @example await recordObservedSpan(dependencies, result.observedSpan)
 */
export async function recordObservedSpan(
  dependencies: ObservedRecordingDependencies,
  span: ObservedSpan | null,
): Promise<void> {
  if (!span) return;
  if (isHostnameExcluded(span.hostname, await listExcludedHostnames())) return;
  const timeZone = (dependencies.readTimeZone ?? readLocalTimeZone)();
  await addObservedSpan(dependencies.database, span, timeZone);
}
