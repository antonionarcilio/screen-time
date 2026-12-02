import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { ScreenTimeDatabase } from '@/storage/database';

/**
 * Live count of stored observed buckets, or `undefined` until the first read. The Data tab uses it
 * to warn before an export that will contain observed browsing totals.
 *
 * @example const count = useObservedBucketCount(database) // 0 means the export has no observed section content
 */
export function useObservedBucketCount(database: ScreenTimeDatabase): number | undefined {
  const [count, setCount] = useState<number | undefined>(undefined);
  useEffect(() => {
    const subscription = liveQuery(() => database.observedBuckets.count()).subscribe({
      next: setCount,
      error: () => setCount(undefined),
    });
    return () => subscription.unsubscribe();
  }, [database]);
  return count;
}
