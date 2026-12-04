import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { ObservedPeriod } from '@/core/observation/observed-period';
import type { ScreenTimeDatabase } from '@/storage/database';
import { queryDiscover, type DiscoverView } from '@/storage/discover-query';
import { useClockTick } from './use-clock-tick';

export type DiscoverViewState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; view: DiscoverView };

interface DiscoverViewOptions {
  period: ObservedPeriod;
  readNow: () => number;
  timeZone: string;
}

// Midnight is the only moment the windows move, so the query restarts once per local day instead
// of at every clock tick.
function dayOfTick(nowMilliseconds: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(nowMilliseconds);
}

/**
 * Live view of the Discover tab for a period (sites, weekly sparklines and the three figures):
 * Dexie re-runs the query whenever the background worker adds to a bucket or an interval. The
 * clock tick keeps the windows moving across midnight.
 *
 * @example const state = useDiscoverView(database, { period: 'thisWeek', readNow: Date.now, timeZone: 'UTC' })
 */
export function useDiscoverView(
  database: ScreenTimeDatabase,
  { period, readNow, timeZone }: DiscoverViewOptions,
): DiscoverViewState {
  const [state, setState] = useState<DiscoverViewState>({ status: 'loading' });
  const day = dayOfTick(useClockTick(readNow), timeZone);
  useEffect(() => {
    const subscription = liveQuery(() =>
      queryDiscover({ database, period, nowMilliseconds: readNow(), timeZone }),
    ).subscribe({
      next: (view) => setState({ status: 'ready', view }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [database, period, day, readNow, timeZone]);
  return state;
}
