import { translate } from '@/platform/translate';
import type { ExcludedHostnameCheck } from '@/schemas/excluded-hostname-draft-check';

/**
 * Localized message for a refused entry; it quotes what the user typed (and, for a conflict, the
 * monitored sites that block it) so the error names the value and what is expected.
 *
 * @example describeExclusionProblem(check, 'bank.com')
 */
export function describeExclusionProblem(check: ExcludedHostnameCheck, typed: string): string {
  if (check.success) return '';
  const value = typed.trim();
  if (check.problem === 'conflict') {
    return translate('excludedSitesErrorConflict', [value, check.conflictingPatterns.join(', ')]);
  }
  const messageName =
    check.problem === 'invalid' ? 'excludedSitesErrorInvalid' : 'excludedSitesErrorDuplicate';
  return translate(messageName, [value]);
}
