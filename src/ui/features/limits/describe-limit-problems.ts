import { translate } from '@/platform/translate';
import type { LimitDraftProblems } from '@/schemas/limit-draft-check';

export interface LimitFormErrors {
  target?: string;
  allowance?: string;
  extra?: string;
  warning?: string;
  form?: string;
}

function describeWarningProblem(problem: 'invalid' | 'not-below-allowance', typed: string): string {
  const messageName =
    problem === 'invalid' ? 'limitsErrorWarningInvalid' : 'limitsErrorWarningTooLarge';
  return translate(messageName, [typed]);
}

/**
 * Turns the machine-readable problems into localized messages that quote what the user typed,
 * so each error names the offending value and says what shape is expected.
 *
 * @example describeLimitProblems({ allowance: 'invalid' }, { allowanceText: '0', extraText: '5', warningText: '', targetName: '' })
 */
export function describeLimitProblems(
  problems: LimitDraftProblems,
  typed: { allowanceText: string; extraText: string; warningText: string; targetName: string },
): LimitFormErrors {
  const errors: LimitFormErrors = {};
  if (problems.target === 'missing') errors.target = translate('limitsErrorTargetMissing');
  if (problems.target === 'duplicate') {
    errors.target = translate('limitsErrorTargetDuplicate', [typed.targetName]);
  }
  if (problems.allowance) {
    errors.allowance = translate('limitsErrorAllowanceInvalid', [typed.allowanceText]);
  }
  if (problems.extra) errors.extra = translate('limitsErrorExtraInvalid', [typed.extraText]);
  if (problems.warning)
    errors.warning = describeWarningProblem(problems.warning, typed.warningText);
  return errors;
}
