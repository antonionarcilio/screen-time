import { useEffect, useState } from 'react';

const TICK_MILLISECONDS = 5_000;

/**
 * The current time, refreshed on a light timer so the interval in progress keeps growing on screen
 * and the day rolls over at midnight. Five seconds is plenty: durations show whole minutes.
 *
 * @example const now = useClockTick(Date.now)
 */
export function useClockTick(readNow: () => number): number {
  const [now, setNow] = useState(readNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(readNow()), TICK_MILLISECONDS);
    return () => clearInterval(timer);
  }, [readNow]);
  return now;
}
