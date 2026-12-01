import { addDays, listDays, weekdayOf, type LocalDayKey } from './local-calendar';
import { localDayOf } from './time-zone-days';

/** Days in a heatmap week; weeks always run Sunday (first) to Saturday (last). */
export const DAYS_PER_WEEK = 7;

/**
 * The Sunday that starts the Sunday-to-Saturday week containing a local day.
 *
 * @example weekStartOf('2026-03-18') // '2026-03-15' (a Sunday)
 */
export function weekStartOf(dayKey: LocalDayKey): LocalDayKey {
  return addDays(dayKey, -weekdayOf(dayKey));
}

/**
 * The week start of "today" in a time zone; the default week of the heatmap. Time is passed in
 * because the core never reads the clock.
 *
 * @example currentWeekStart(Date.now(), 'America/Sao_Paulo')
 */
export function currentWeekStart(nowMilliseconds: number, timeZone: string): LocalDayKey {
  return weekStartOf(localDayOf(nowMilliseconds, timeZone));
}

/** The seven days of the week that starts on `weekStart`, Sunday first. */
export function listWeekDays(weekStart: LocalDayKey): LocalDayKey[] {
  assertWeekStart(weekStart);
  return listDays(weekStart, addDays(weekStart, DAYS_PER_WEEK - 1));
}

/** Rejects a day that is not a Sunday, naming it (the week comes from UI state). */
export function assertWeekStart(weekStart: LocalDayKey): void {
  if (weekdayOf(weekStart) === 0) return;
  throw new Error(
    `Invalid week start: got ${JSON.stringify(weekStart)}, expected a Sunday as "YYYY-MM-DD" (use weekStartOf)`,
  );
}
