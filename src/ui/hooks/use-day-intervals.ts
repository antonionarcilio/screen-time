import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { StoredInterval } from '@/schemas/interval';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listIntervalsInRange } from '@/storage/interval-repository';

export type DayIntervalsState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; intervals: StoredInterval[] };

/**
 * Live view of the intervals overlapping `[from, to)`: Dexie re-runs the query whenever any
 * context (for instance the background worker) writes an interval, so no polling is needed.
 *
 * @example const state = useDayIntervals(database, dayStart, dayEnd)
 */
export function useDayIntervals(
  database: ScreenTimeDatabase,
  from: number,
  to: number,
): DayIntervalsState {
  const [state, setState] = useState<DayIntervalsState>({ status: 'loading' });
  useEffect(() => {
    const subscription = liveQuery(() => listIntervalsInRange(database, from, to)).subscribe({
      next: (intervals) => setState({ status: 'ready', intervals }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [database, from, to]);
  return state;
}
