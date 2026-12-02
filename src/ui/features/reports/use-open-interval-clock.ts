import { useEffect, useMemo, useState } from 'react';
import type { OpenInterval } from '@/schemas/tracking-state';
import { loadTrackingState } from '@/storage/tracking-state-repository';

export interface OpenIntervalClock {
  openInterval: OpenInterval | null;
  nowMilliseconds: number;
}

// The worker only writes the open interval on events, so a slow tick is enough to keep the
// in-progress time moving without a message bus (there is none in v1). Refreshing the whole
// report every second is not worth the recomputation, so the seconds of the running interval
// advance in steps of this tick (the popup, which is tiny, ticks every second instead).
const TICK_MILLISECONDS = 15_000;

async function readClock(): Promise<OpenIntervalClock> {
  try {
    const { openInterval } = await loadTrackingState();
    return { openInterval, nowMilliseconds: Date.now() };
  } catch {
    // An unreadable session state must not break past-range reports: show stored time only.
    return { openInterval: null, nowMilliseconds: Date.now() };
  }
}

/**
 * The interval in progress plus the current time, refreshed on a timer. Reports that include
 * today count the interval up to `nowMilliseconds`; other ranges simply ignore it. This is also
 * the report's only clock, so the page crosses midnight on its own.
 *
 * @example const { openInterval, nowMilliseconds } = useOpenIntervalClock()
 */
export function useOpenIntervalClock(): OpenIntervalClock {
  const [clock, setClock] = useState<OpenIntervalClock>(() => ({
    openInterval: null,
    nowMilliseconds: Date.now(),
  }));
  useEffect(() => {
    let active = true;
    const refresh = () => void readClock().then((next) => active && setClock(next));
    refresh();
    const timer = setInterval(refresh, TICK_MILLISECONDS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return useMemo(() => clock, [clock]);
}
