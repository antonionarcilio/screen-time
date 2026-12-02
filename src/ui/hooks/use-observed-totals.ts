import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { resolveObservedDayRange, type ObservedPeriod } from '@/core/observation/observed-period';
import type { ObservedHostnameTotal } from '@/core/observation/observed-totals';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listObservedTotals } from '@/storage/observed-bucket-repository';
import { useClockTick } from './use-clock-tick';

export type ObservedTotalsState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; totals: ObservedHostnameTotal[] };

interface ObservedTotalsOptions {
  period: ObservedPeriod;
  readNow: () => number;
  timeZone: string;
}

/**
 * Live view of the observed hostnames with their total over a period, largest first: Dexie re-runs
 * the query whenever the background worker adds to a bucket. The clock tick keeps "last N days"
 * moving across midnight; the query only restarts when the resulting day range actually changes.
 *
 * @example const state = useObservedTotals(database, { period: 'last7days', readNow: Date.now, timeZone: 'UTC' })
 */
export function useObservedTotals(
  database: ScreenTimeDatabase,
  { period, readNow, timeZone }: ObservedTotalsOptions,
): ObservedTotalsState {
  const [state, setState] = useState<ObservedTotalsState>({ status: 'loading' });
  const range = resolveObservedDayRange(period, useClockTick(readNow), timeZone);
  const firstDay = range?.firstDay;
  const lastDay = range?.lastDay;
  useEffect(() => {
    const bounds =
      firstDay === undefined || lastDay === undefined ? undefined : { firstDay, lastDay };
    const subscription = liveQuery(() => listObservedTotals(database, bounds)).subscribe({
      next: (totals) => setState({ status: 'ready', totals }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [database, firstDay, lastDay]);
  return state;
}
