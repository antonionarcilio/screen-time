import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

export type LiveQueryValue<Value> =
  { status: 'loading' } | { status: 'failed'; detail: string } | { status: 'ready'; value: Value };

/**
 * Dexie `liveQuery` as state: runs `read` and again whenever the IndexedDB data it touched
 * changes. `read` must be memoised (`useCallback`), because a new function resubscribes. While a
 * new `read` loads, the previous value stays, so a card does not blink between ranges.
 *
 * @example const state = useLiveQueryValue(useCallback(() => queryLimitAdherence(query), [query]))
 */
export function useLiveQueryValue<Value>(read: () => Promise<Value>): LiveQueryValue<Value> {
  const [state, setState] = useState<LiveQueryValue<Value>>({ status: 'loading' });
  useEffect(() => {
    const subscription = liveQuery(read).subscribe({
      next: (value) => setState({ status: 'ready', value }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [read]);
  return state;
}
