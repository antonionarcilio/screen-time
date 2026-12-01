import { translate } from '@/platform/translate';
import type { DraftProblems } from '@/schemas/monitoring-rule-draft-check';

export interface RuleFormErrors {
  hostnamePattern?: string;
  displayName?: string;
  form?: string;
}

/**
 * Turns the machine-readable problems into localized messages that quote what the user typed,
 * so the error names the offending value and says what shape is expected.
 *
 * @example describeDraftProblems({ hostnamePattern: 'invalid' }, { hostnamePattern: 'x', displayName: 'X' })
 */
export function describeDraftProblems(
  problems: DraftProblems,
  typed: { hostnamePattern: string; displayName: string },
): RuleFormErrors {
  const errors: RuleFormErrors = {};
  if (problems.hostnamePattern) {
    const messageName = `monitoredSitesErrorHostname${problems.hostnamePattern === 'invalid' ? 'Invalid' : 'Duplicate'}`;
    errors.hostnamePattern = translate(messageName, [typed.hostnamePattern.trim()]);
  }
  if (problems.displayName) {
    errors.displayName = translate('monitoredSitesErrorNameInvalid', [typed.displayName.trim()]);
  }
  return errors;
}
