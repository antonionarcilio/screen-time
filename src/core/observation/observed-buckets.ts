import { splitSpanByLocalHour, type TimeSpan } from '@/core/reporting/hour-splitting';
import type { LocalDayKey } from '@/core/reporting/local-calendar';

/** Time spent on an observed hostname, before it is split into buckets. */
export interface ObservedSpan extends TimeSpan {
  hostname: string;
}

/** Milliseconds to add to the bucket of (local day, local hour, hostname). */
export interface ObservedBucketIncrement {
  day: LocalDayKey;
  /** Local hour of day, 0 to 23. */
  hour: number;
  hostname: string;
  milliseconds: number;
}

/**
 * Cuts a span at every local hour (and so every local midnight) and names the bucket each piece
 * belongs to. The day and hour are the local ones AT RECORDING TIME, in the zone passed in. Known
 * limit: buckets already stored keep their day and hour when the user's time zone later changes;
 * they are never rewritten, because the original instants are deliberately not kept.
 *
 * @example splitSpanIntoBuckets({ hostname: 'reddit.com', startedAt: nineFifty, endedAt: tenTen }, 'UTC') // two increments of 10 minutes, hours 9 and 10
 */
export function splitSpanIntoBuckets(
  span: ObservedSpan,
  timeZone: string,
): ObservedBucketIncrement[] {
  return splitSpanByLocalHour(span, timeZone).map((slice) => ({
    ...slice,
    hostname: span.hostname,
  }));
}
