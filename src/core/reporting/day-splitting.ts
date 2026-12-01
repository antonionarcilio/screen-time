import { addDays, type LocalDayKey } from './local-calendar';
import { localDayOf, startOfLocalDay } from './time-zone-days';

export interface TimeSpan {
  startedAt: number;
  endedAt: number;
}

export interface DaySlice {
  day: LocalDayKey;
  milliseconds: number;
}

/**
 * Cuts a span at every local midnight, so an interval running past midnight counts toward both
 * days (user story 42). Midnights are found through the zone, so 23 and 25 hour days work.
 *
 * @example splitSpanByLocalDay({ startedAt: lateEvening, endedAt: pastMidnight }, 'America/Sao_Paulo')
 */
export function splitSpanByLocalDay(span: TimeSpan, timeZone: string): DaySlice[] {
  const slices: DaySlice[] = [];
  let day = localDayOf(span.startedAt, timeZone);
  let cursor = span.startedAt;
  while (cursor < span.endedAt) {
    const nextMidnight = startOfLocalDay(addDays(day, 1), timeZone);
    const sliceEnd = Math.min(nextMidnight, span.endedAt);
    slices.push({ day, milliseconds: sliceEnd - cursor });
    cursor = sliceEnd;
    day = addDays(day, 1);
  }
  return slices;
}
