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

const MILLISECONDS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;

function assertValidMilliseconds(milliseconds: number): void {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    throw new Error(
      `Invalid duration: got ${milliseconds}, expected a finite number of milliseconds >= 0`,
    );
  }
}

const twoDigits = (value: number) => String(value).padStart(2, '0');

/**
 * A duration as a digital clock, "HH:mm:ss". Hours are not wrapped at 24 (a week's total easily
 * passes it) and seconds are floored, so the display never runs ahead of the real time. Digits and
 * colons are language-neutral, so no unit labels are needed.
 *
 * @example formatClockDuration(3_905_000) // '01:05:05'
 * @example formatClockDuration(93_509_000) // '25:58:29'
 */
export function formatClockDuration(milliseconds: number): string {
  assertValidMilliseconds(milliseconds);
  const totalSeconds = Math.floor(milliseconds / MILLISECONDS_PER_SECOND);
  const totalMinutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${twoDigits(hours)}:${twoDigits(minutes)}:${twoDigits(seconds)}`;
}

/**
 * The compact "HH:mm" form for chart axis ticks, where seconds on every tick would be noise.
 * Minutes are floored and hours are not wrapped.
 *
 * @example formatClockAxisDuration(3_905_000) // '01:05'
 */
export function formatClockAxisDuration(milliseconds: number): string {
  return formatClockDuration(milliseconds).slice(0, -3);
}

/**
 * A countdown-style clock: "mm:ss" under one hour and "h:mm:ss" from one hour on. Used where the
 * seconds matter (the popup's remaining time) but a leading "00:" would be noise.
 *
 * @example formatCompactClockDuration(1_062_000) // '17:42'
 * @example formatCompactClockDuration(3_905_000) // '1:05:05'
 */
export function formatCompactClockDuration(milliseconds: number): string {
  const clock = formatClockDuration(milliseconds);
  return clock.startsWith('00:') ? clock.slice(3) : clock.replace(/^0/, '');
}
