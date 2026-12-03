import { limitDayBounds } from '../limits/limit-usage';
import { splitSpanByLocalHour, type TimeSpan } from './hour-splitting';

const HOURS_PER_DAY = 24;

export interface HourlyTotalsInput {
  intervals: readonly TimeSpan[];
  openInterval: { startedAt: number } | null;
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  /** IANA time zone whose midnights bound the day, such as "America/Sao_Paulo". */
  timeZone: string;
}

/**
 * Milliseconds of counted time in each local hour (0 to 23) of the day that contains `now`, for
 * the popup's hourly bars. Spans are clipped to the day and the open interval counts up to `now`.
 *
 * @example hourlyTotalsToday({ intervals, openInterval: null, now, timeZone: 'UTC' })[9] // time spent from 09:00 to 09:59
 */
export function hourlyTotalsToday(input: HourlyTotalsInput): number[] {
  const bounds = limitDayBounds(input.now, input.timeZone);
  const spans: TimeSpan[] = [...input.intervals];
  if (input.openInterval !== null) {
    spans.push({ startedAt: input.openInterval.startedAt, endedAt: input.now });
  }
  const totals = new Array<number>(HOURS_PER_DAY).fill(0);
  for (const span of spans) {
    const clipped = {
      startedAt: Math.max(span.startedAt, bounds.start),
      endedAt: Math.min(span.endedAt, bounds.end),
    };
    for (const slice of splitSpanByLocalHour(clipped, input.timeZone)) {
      totals[slice.hour] = (totals[slice.hour] ?? 0) + slice.milliseconds;
    }
  }
  return totals;
}
