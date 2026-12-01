import { addDays, type LocalDayKey } from './local-calendar';
import { DAYS_PER_WEEK, weekStartOf } from './local-week';
import { localDayOf } from './time-zone-days';

/** The weeks a user may open: from the oldest recorded one to the current one, both Sundays. */
export interface SelectableWeeks {
  earliest: LocalDayKey;
  latest: LocalDayKey;
  /** Today in the time zone: the last day the date input may take. */
  today: LocalDayKey;
}

export interface SelectableWeeksInput {
  /** Start of the oldest recorded interval (stored or in progress); null when nothing is recorded. */
  oldestStartedAt: number | null;
  nowMilliseconds: number;
  timeZone: string;
}

/**
 * The first and last week the selector may show. Future weeks are never selectable; the earliest
 * is the week of the oldest recorded interval, or the current week when nothing is recorded (so
 * "previous" stays disabled instead of leading into empty history). Time is passed in because the
 * core never reads the clock.
 *
 * @example selectableWeeks({ oldestStartedAt: null, nowMilliseconds: Date.now(), timeZone: 'UTC' })
 */
export function selectableWeeks(input: SelectableWeeksInput): SelectableWeeks {
  const today = localDayOf(input.nowMilliseconds, input.timeZone);
  const latest = weekStartOf(today);
  if (input.oldestStartedAt === null) return { earliest: latest, latest, today };
  const oldestWeek = weekStartOf(localDayOf(input.oldestStartedAt, input.timeZone));
  // An interval dated after "now" (clock skew) must not push the earliest week into the future.
  return { earliest: oldestWeek < latest ? oldestWeek : latest, latest, today };
}

/** Moves a Sunday by whole weeks, staying inside the selectable range. */
export function stepWeek(
  weekStart: LocalDayKey,
  weeks: number,
  selectable: SelectableWeeks,
): LocalDayKey {
  return clampWeek(addDays(weekStart, weeks * DAYS_PER_WEEK), selectable);
}

/**
 * The selectable week that contains a picked day; a day before the recorded history or after
 * today lands on the nearest selectable week.
 *
 * @example weekContaining('2026-03-18', selectable) // '2026-03-15' when that week is selectable
 */
export function weekContaining(day: LocalDayKey, selectable: SelectableWeeks): LocalDayKey {
  return clampWeek(weekStartOf(day), selectable);
}

function clampWeek(weekStart: LocalDayKey, { earliest, latest }: SelectableWeeks): LocalDayKey {
  if (weekStart < earliest) return earliest;
  return weekStart > latest ? latest : weekStart;
}

/** The smallest of several optional start times, or null when none is known. */
export function earliestStart(starts: readonly (number | null | undefined)[]): number | null {
  const known = starts.filter((start): start is number => typeof start === 'number');
  return known.length === 0 ? null : Math.min(...known);
}
