import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { ScreenTimeDatabase } from '@/storage/database';
import { queryOldestIntervalStart } from '@/storage/oldest-interval-query';

/**
 * Start of the oldest stored interval, live: it follows new, deleted and imported history. Null
 * while loading or when nothing is stored; both leave "previous week" disabled, the safe state.
 *
 * @example const oldestStartedAt = useOldestIntervalStart(database)
 */
export function useOldestIntervalStart(database: ScreenTimeDatabase): number | null {
  const [oldestStartedAt, setOldestStartedAt] = useState<number | null>(null);
  useEffect(() => {
    const subscription = liveQuery(() => queryOldestIntervalStart(database)).subscribe({
      next: setOldestStartedAt,
      // A failed read must not break the heatmap: the selector just stays on the current week.
      error: () => setOldestStartedAt(null),
    });
    return () => subscription.unsubscribe();
  }, [database]);
  return oldestStartedAt;
}
