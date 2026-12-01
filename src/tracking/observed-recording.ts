import type { ObservedSpan } from '@/core/observation/observed-buckets';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { ScreenTimeDatabase } from '@/storage/database';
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
 * @example await recordObservedSpan(dependencies, result.observedSpan)
 */
export async function recordObservedSpan(
  dependencies: ObservedRecordingDependencies,
  span: ObservedSpan | null,
): Promise<void> {
  if (!span) return;
  const timeZone = (dependencies.readTimeZone ?? readLocalTimeZone)();
  await addObservedSpan(dependencies.database, span, timeZone);
}
