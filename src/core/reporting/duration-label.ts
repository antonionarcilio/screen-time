const MILLISECONDS_PER_MINUTE = 60_000;

export interface DurationParts {
  hours: number;
  minutes: number;
}

/**
 * Splits a duration into whole hours and minutes, rounding to the nearest minute so 59.6 minutes
 * reads "1h" instead of "59m".
 *
 * @example splitDuration(5_400_000) // { hours: 1, minutes: 30 }
 */
export function splitDuration(milliseconds: number): DurationParts {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    throw new Error(
      `Invalid duration: got ${milliseconds}, expected a finite number of milliseconds >= 0`,
    );
  }
  const totalMinutes = Math.round(milliseconds / MILLISECONDS_PER_MINUTE);
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

/**
 * Readable "1h 30m" label for report totals. Under a minute shows "<1m" for any non-zero time so
 * a brief visit never looks like it did not happen.
 *
 * @example formatDurationLabel(5_400_000) // '1h 30m'
 * @example formatDurationLabel(20_000) // '<1m'
 */
export function formatDurationLabel(milliseconds: number): string {
  const { hours, minutes } = splitDuration(milliseconds);
  if (hours === 0 && minutes === 0) return milliseconds > 0 ? '<1m' : '0m';
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}
