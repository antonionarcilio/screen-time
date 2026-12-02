import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { ReportRange } from '@/core/reporting/report-range';
import type { ScreenTimeDatabase } from '@/storage/database';
import { totalObservedMilliseconds } from '@/storage/observed-bucket-repository';

export type OutsideListTotalState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; milliseconds: number };

/**
 * Live total of the time observed outside the monitored list over the report's range. The range
 * holds local day keys, the same keys the observed buckets use, so no further zone math is needed.
 * The interval still in progress is NOT added: observed sessions reach the buckets only when they
 * close, so the figure can lag by the current session (accepted, it is a rough "where does my time
 * go" number, not a stopwatch).
 *
 * @example const state = useOutsideListTotal(database, { firstDay: '2026-03-09', lastDay: '2026-03-15' })
 */
export function useOutsideListTotal(
  database: ScreenTimeDatabase,
  range: ReportRange,
): OutsideListTotalState {
  const { firstDay, lastDay } = range;
  const [state, setState] = useState<OutsideListTotalState>({ status: 'loading' });
  useEffect(() => {
    const subscription = liveQuery(() =>
      totalObservedMilliseconds(database, { firstDay, lastDay }),
    ).subscribe({
      next: (milliseconds) => setState({ status: 'ready', milliseconds }),
      error: (error: Error) => setState({ status: 'failed', detail: error.message }),
    });
    return () => subscription.unsubscribe();
  }, [database, firstDay, lastDay]);
  return state;
}
