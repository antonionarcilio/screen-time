import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { ObservedHostnameTotal } from '@/core/observation/observed-totals';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listObservedTotals } from '@/storage/observed-bucket-repository';

export type ObservedTotalsState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; totals: ObservedHostnameTotal[] };

/**
 * Live view of the observed hostnames with their total over everything retained, largest first:
 * Dexie re-runs the query whenever the background worker adds to a bucket.
 *
 * @example const state = useObservedTotals(database)
 */
export function useObservedTotals(database: ScreenTimeDatabase): ObservedTotalsState {
  const [state, setState] = useState<ObservedTotalsState>({ status: 'loading' });
  useEffect(() => {
    const subscription = liveQuery(() => listObservedTotals(database)).subscribe({
      next: (totals) => setState({ status: 'ready', totals }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [database]);
  return state;
}
