import { translate } from '@/platform/translate';
import { retentionDaysSchema } from '@/schemas/retention-days';

export type RetentionDaysCheck =
  { success: true; days: number } | { success: false; message: string };

const WHOLE_NUMBER = /^\d+$/;

/**
 * Validates what the user typed as a number of days with the same schema the delete query
 * enforces, and words the failure with the typed value and the accepted shape.
 *
 * @example checkRetentionDaysInput('0') // { success: false, message: '"0" is not a valid ...' }
 */
export function checkRetentionDaysInput(typed: string): RetentionDaysCheck {
  const trimmed = typed.trim();
  const parsed = WHOLE_NUMBER.test(trimmed) ? retentionDaysSchema.safeParse(Number(trimmed)) : null;
  if (parsed?.success) return { success: true, days: parsed.data };
  return { success: false, message: translate('dataDeleteDaysInvalid', [trimmed]) };
}
