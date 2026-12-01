import { translate } from '@/platform/translate';
import {
  MAXIMUM_IDLE_THRESHOLD_SECONDS,
  MINIMUM_IDLE_THRESHOLD_SECONDS,
  idleThresholdSecondsSchema,
} from '@/schemas/settings';

export type IdleThresholdInputCheck =
  { success: true; seconds: number } | { success: false; message: string };

const WHOLE_NUMBER = /^\d+$/;

/**
 * Validates what the user typed in the idle threshold field with the same schema the repository
 * enforces, and words the failure with the typed value and the accepted range.
 *
 * @example checkIdleThresholdInput('10') // { success: false, message: '"10" is not a valid ...' }
 */
export function checkIdleThresholdInput(typed: string): IdleThresholdInputCheck {
  const trimmed = typed.trim();
  const parsed = WHOLE_NUMBER.test(trimmed)
    ? idleThresholdSecondsSchema.safeParse(Number(trimmed))
    : null;
  if (parsed?.success) return { success: true, seconds: parsed.data };
  const message = translate('settingsErrorIdleThresholdInvalid', [
    trimmed,
    String(MINIMUM_IDLE_THRESHOLD_SECONDS),
    String(MAXIMUM_IDLE_THRESHOLD_SECONDS),
  ]);
  return { success: false, message };
}
