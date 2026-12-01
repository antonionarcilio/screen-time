export interface DurationUnits {
  hour: string;
  minute: string;
  lessThanOneMinute: string;
}

const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

/**
 * Hours and minutes, never raw seconds. Seconds are dropped on purpose: the popup and the reports
 * read at minute granularity, and a ticking seconds counter would be noise. The unit labels come
 * from the caller because the core has no access to translations.
 *
 * @example formatDuration(3_900_000, { hour: 'h', minute: 'min', lessThanOneMinute: '<1 min' }) // '1h 5min'
 * @example formatDuration(20_000, units) // '<1 min'
 */
export function formatDuration(milliseconds: number, units: DurationUnits): string {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    throw new Error(
      `Invalid duration: got ${milliseconds}, expected a finite number of milliseconds >= 0`,
    );
  }
  const totalMinutes = Math.floor(milliseconds / MILLISECONDS_PER_MINUTE);
  if (totalMinutes === 0) return units.lessThanOneMinute;
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${minutes}${units.minute}`;
  if (minutes === 0) return `${hours}${units.hour}`;
  return `${hours}${units.hour} ${minutes}${units.minute}`;
}
