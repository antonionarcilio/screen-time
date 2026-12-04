import { formatDuration, type DurationUnits } from './format-duration';

export interface ReportDurationUnits extends DurationUnits {
  second: string;
}

const MILLISECONDS_PER_SECOND = 1_000;
const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;

function assertValidMilliseconds(milliseconds: number): void {
  if (Number.isFinite(milliseconds) && milliseconds >= 0) return;
  throw new Error(
    `Invalid duration: got ${milliseconds}, expected a finite number of milliseconds >= 0`,
  );
}

function hoursAndMinutes(totalMinutes: number, units: DurationUnits): string {
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = String(totalMinutes % MINUTES_PER_HOUR).padStart(2, '0');
  return `${hours}${units.hour} ${minutes}${units.minute}`;
}

/**
 * The duration the report cards and charts write: "6h 25min" (minutes always two digits next to
 * hours, as in the prototype), "52min" under an hour and "<1min" under a minute. Seconds are
 * dropped on purpose; use `formatDurationWithSeconds` where they matter.
 *
 * @example formatReportDuration(23_100_000, units) // '6h 25min'
 */
export function formatReportDuration(milliseconds: number, units: DurationUnits): string {
  assertValidMilliseconds(milliseconds);
  const totalMinutes = Math.floor(milliseconds / MILLISECONDS_PER_MINUTE);
  if (totalMinutes === 0) return units.lessThanOneMinute;
  if (totalMinutes < MINUTES_PER_HOUR) return `${totalMinutes}${units.minute}`;
  return hoursAndMinutes(totalMinutes, units);
}

function minutesAndSeconds(totalSeconds: number, units: ReportDurationUnits): string {
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const rest = totalSeconds % SECONDS_PER_MINUTE;
  if (minutes === 0) return `${rest}${units.second}`;
  const whole = `${minutes}${units.minute}`;
  return rest === 0 ? whole : `${whole} ${rest}${units.second}`;
}

/**
 * Like `formatReportDuration` but keeps the seconds below one hour ("1min 48s"), for the average
 * length of a session. From one hour on the seconds are noise and are dropped.
 *
 * @example formatDurationWithSeconds(108_000, units) // '1min 48s'
 */
export function formatDurationWithSeconds(
  milliseconds: number,
  units: ReportDurationUnits,
): string {
  assertValidMilliseconds(milliseconds);
  const totalSeconds = Math.floor(milliseconds / MILLISECONDS_PER_SECOND);
  if (totalSeconds >= MINUTES_PER_HOUR * SECONDS_PER_MINUTE) {
    return formatReportDuration(milliseconds, units);
  }
  return minutesAndSeconds(totalSeconds, units);
}

/**
 * The tick label of a duration axis: a bare "0" for the origin, otherwise the compact form of
 * `formatDuration` ("2h", "30min").
 *
 * @example formatChartAxisHours(7_200_000, units) // '2h'
 */
export function formatChartAxisHours(milliseconds: number, units: DurationUnits): string {
  return milliseconds === 0 ? '0' : formatDuration(milliseconds, units);
}
