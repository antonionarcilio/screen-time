import { formatDuration } from '@/core/reporting/format-duration';
import {
  formatChartAxisHours,
  formatDurationWithSeconds,
  formatReportDuration,
} from '@/core/reporting/report-duration';
import { translate } from '@/platform/translate';

function readUnits() {
  return {
    hour: translate('durationHourUnit'),
    minute: translate('durationMinuteUnit'),
    second: translate('durationSecondUnit'),
    lessThanOneMinute: translate('durationLessThanOneMinute'),
  };
}

/**
 * A duration in the user's language, as hours and minutes.
 *
 * @example translateDuration(3_900_000) // "1h 5min"
 */
export function translateDuration(milliseconds: number): string {
  return formatDuration(milliseconds, readUnits());
}

/**
 * A duration as the Reports tab writes it, with the minutes always in two digits next to hours.
 *
 * @example translateReportDuration(23_100_000) // "6h 25min"
 */
export function translateReportDuration(milliseconds: number): string {
  return formatReportDuration(milliseconds, readUnits());
}

/**
 * A duration that keeps the seconds below one hour, for the average length of a session.
 *
 * @example translateDurationWithSeconds(108_000) // "1min 48s"
 */
export function translateDurationWithSeconds(milliseconds: number): string {
  return formatDurationWithSeconds(milliseconds, readUnits());
}

/**
 * A tick label of a duration axis: "0", "2h", "30min".
 *
 * @example translateAxisDuration(7_200_000) // "2h"
 */
export function translateAxisDuration(milliseconds: number): string {
  return formatChartAxisHours(milliseconds, readUnits());
}
