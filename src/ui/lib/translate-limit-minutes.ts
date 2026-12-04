import { translate } from '@/platform/translate';
import { translateDuration } from './translate-duration';

const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

/**
 * A limit's minutes the way the limits table writes them: "45 min" under an hour, "1h 30min" from
 * an hour up (the prototype spaces the unit only in the first form).
 *
 * @example translateLimitMinutes(45) // "45 min"
 * @example translateLimitMinutes(90) // "1h 30min"
 */
export function translateLimitMinutes(minutes: number): string {
  if (minutes < MINUTES_PER_HOUR) return `${minutes} ${translate('durationMinuteUnit')}`;
  return translateDuration(minutes * MILLISECONDS_PER_MINUTE);
}
