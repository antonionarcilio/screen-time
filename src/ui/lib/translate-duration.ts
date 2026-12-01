import { formatDuration } from '@/core/reporting/format-duration';
import { translate } from '@/platform/translate';

/**
 * A duration in the user's language, as hours and minutes.
 *
 * @example translateDuration(3_900_000) // "1h 5min"
 */
export function translateDuration(milliseconds: number): string {
  return formatDuration(milliseconds, {
    hour: translate('durationHourUnit'),
    minute: translate('durationMinuteUnit'),
    lessThanOneMinute: translate('durationLessThanOneMinute'),
  });
}
