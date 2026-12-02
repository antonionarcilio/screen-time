import { translate } from '@/platform/translate';
import { observedRetentionDaysSchema } from '@/schemas/settings';

export type ObservedRetentionInputCheck =
  { success: true; days: number } | { success: false; message: string };

const WHOLE_NUMBER = /^\d+$/;

/**
 * Validates what the user typed in the retention field with the same schema the repository
 * enforces, and words the failure with the typed value and the expected shape.
 *
 * @example checkObservedRetentionInput('0') // { success: false, message: '"0" is not a valid ...' }
 */
export function checkObservedRetentionInput(typed: string): ObservedRetentionInputCheck {
  const trimmed = typed.trim();
  const parsed = WHOLE_NUMBER.test(trimmed)
    ? observedRetentionDaysSchema.safeParse(Number(trimmed))
    : null;
  if (parsed?.success) return { success: true, days: parsed.data };
  return { success: false, message: translate('settingsErrorObservedRetentionInvalid', [trimmed]) };
}
