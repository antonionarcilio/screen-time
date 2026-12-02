import { useEffect, useState } from 'react';

const DEFAULT_TICK_MILLISECONDS = 5_000;

/**
 * The current time, refreshed on a light timer so the interval in progress keeps growing on screen
 * and the day rolls over at midnight. The default of five seconds suits screens that show whole
 * minutes; a screen that shows seconds passes a shorter interval.
 *
 * @example const now = useClockTick(Date.now)
 * @example const now = useClockTick(Date.now, 1_000)
 */
export function useClockTick(
  readNow: () => number,
  tickMilliseconds: number = DEFAULT_TICK_MILLISECONDS,
): number {
  const [now, setNow] = useState(readNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(readNow()), tickMilliseconds);
    return () => clearInterval(timer);
  }, [readNow, tickMilliseconds]);
  return now;
}
