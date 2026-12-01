/** A local calendar day as "YYYY-MM-DD" (always zero-padded, so keys sort chronologically). */
export type LocalDayKey = string;

const DAY_KEY_SHAPE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a day key into its numeric parts, rejecting impossible dates such as "2026-02-30".
 *
 * @example parseLocalDayKey('2026-03-09') // { year: 2026, month: 3, day: 9 }
 */
export function parseLocalDayKey(dayKey: string): { year: number; month: number; day: number } {
  const parts = DAY_KEY_SHAPE.exec(dayKey);
  const [year, month, day] = [Number(parts?.[1]), Number(parts?.[2]), Number(parts?.[3])];
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (parts === null || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new Error(
      `Invalid local day: got ${JSON.stringify(dayKey)}, expected a real calendar day like "2026-03-09"`,
    );
  }
  return { year, month, day };
}

function formatDayKey(year: number, month: number, day: number): LocalDayKey {
  const pad = (value: number, width: number) => String(value).padStart(width, '0');
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/**
 * Moves a day key by whole calendar days. Done on the calendar (UTC arithmetic over the date
 * fields only), never by adding 24 hours, so daylight-saving days of 23 or 25 hours stay correct.
 *
 * @example addDays('2026-03-01', -1) // '2026-02-28'
 */
export function addDays(dayKey: LocalDayKey, amount: number): LocalDayKey {
  const { year, month, day } = parseLocalDayKey(dayKey);
  const moved = new Date(Date.UTC(year, month - 1, day + amount));
  return formatDayKey(moved.getUTCFullYear(), moved.getUTCMonth() + 1, moved.getUTCDate());
}

/** First day of the month containing `dayKey`. */
export function firstDayOfMonth(dayKey: LocalDayKey): LocalDayKey {
  const { year, month } = parseLocalDayKey(dayKey);
  return formatDayKey(year, month, 1);
}

/**
 * Every day from `firstDay` to `lastDay`, inclusive, in order.
 *
 * @example listDays('2026-03-30', '2026-04-01') // ['2026-03-30', '2026-03-31', '2026-04-01']
 */
export function listDays(firstDay: LocalDayKey, lastDay: LocalDayKey): LocalDayKey[] {
  const days: LocalDayKey[] = [];
  for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) days.push(day);
  return days;
}

/**
 * Day of the week of a calendar day, 0 for Sunday to 6 for Saturday (the `Date#getUTCDay`
 * numbering). Read from the date fields alone, so no time zone is involved.
 *
 * @example weekdayOf('2026-03-15') // 0 (a Sunday)
 */
export function weekdayOf(dayKey: LocalDayKey): number {
  const { year, month, day } = parseLocalDayKey(dayKey);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}
