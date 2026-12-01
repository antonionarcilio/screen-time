import type { LocalDayKey } from './local-calendar';
import { readLocalClock } from './time-zone-days';

export interface TimeSpan {
  startedAt: number;
  endedAt: number;
}

export interface HourSlice {
  day: LocalDayKey;
  /** Local hour of day, 0 to 23. */
  hour: number;
  milliseconds: number;
}

const HOUR_MILLISECONDS = 3_600_000;

function sliceFrom(cursor: number, spanEnd: number, timeZone: string): HourSlice {
  const { day, hour, offsetMilliseconds } = readLocalClock(cursor, timeZone);
  // Hour boundaries are measured on the wall clock (instant plus offset), so zones with a
  // half-hour offset still cut at local :00.
  const wallClock = cursor + offsetMilliseconds;
  const untilNextHour = HOUR_MILLISECONDS - (wallClock % HOUR_MILLISECONDS);
  return { day, hour, milliseconds: Math.min(untilNextHour, spanEnd - cursor) };
}

/**
 * Cuts a span at every local hour boundary, so time is attributed to the hour (and day) it was
 * actually spent in. Walking the real timeline keeps daylight-saving days right: the repeated
 * hour of a fall-back day lands in the same hour bucket twice, the skipped one gets nothing.
 *
 * @example splitSpanByLocalHour({ startedAt: nineFifty, endedAt: tenTen }, 'America/Sao_Paulo') // [{ hour: 9, 10min }, { hour: 10, 10min }]
 */
export function splitSpanByLocalHour(span: TimeSpan, timeZone: string): HourSlice[] {
  const slices: HourSlice[] = [];
  let cursor = span.startedAt;
  while (cursor < span.endedAt) {
    const slice = sliceFrom(cursor, span.endedAt, timeZone);
    slices.push(slice);
    cursor += slice.milliseconds;
  }
  return slices;
}
