import {
  allowanceMinutesSchema,
  extraMinutesSchema,
  limitDraftSchema,
  limitTargetKey,
  type Limit,
  type LimitDraft,
  type LimitMode,
  type LimitTarget,
} from './limit';

export interface TypedLimit {
  /** Null while nothing is picked in the target field. */
  target: LimitTarget | null;
  allowanceText: string;
  mode: LimitMode;
  extraText: string;
  enabled: boolean;
}

export interface LimitDraftProblems {
  target?: 'missing' | 'duplicate';
  allowance?: 'invalid';
  extra?: 'invalid';
}

export type LimitDraftCheck =
  { success: true; draft: LimitDraft } | { success: false; problems: LimitDraftProblems };

const DIGITS_ONLY = /^\d+$/;

// Typed text becomes a number only when it is plain digits; anything else is passed on as typed so
// the error quotes what the user wrote ("1.5", "abc", "") instead of NaN.
export function parseTypedMinutes(text: string): number | string {
  const trimmed = text.trim();
  return DIGITS_ONLY.test(trimmed) ? Number(trimmed) : text;
}

function findTargetProblem(
  target: LimitTarget | null,
  limits: readonly Limit[],
  ignoredLimitId: string | undefined,
): LimitDraftProblems['target'] {
  if (target === null) return 'missing';
  const key = limitTargetKey(target);
  const taken = limits.some(
    (limit) => limit.id !== ignoredLimitId && limitTargetKey(limit.target) === key,
  );
  return taken ? 'duplicate' : undefined;
}

function findProblems(
  typed: TypedLimit,
  limits: readonly Limit[],
  ignoredLimitId: string | undefined,
): LimitDraftProblems {
  const problems: LimitDraftProblems = {};
  const targetProblem = findTargetProblem(typed.target, limits, ignoredLimitId);
  if (targetProblem) problems.target = targetProblem;
  if (!allowanceMinutesSchema.safeParse(parseTypedMinutes(typed.allowanceText)).success) {
    problems.allowance = 'invalid';
  }
  if (!extraMinutesSchema.safeParse(parseTypedMinutes(typed.extraText)).success) {
    problems.extra = 'invalid';
  }
  return problems;
}

/**
 * Says which field of what the user typed is wrong and why. The UI maps these codes to localized
 * messages; the repository still enforces the same rules by throwing.
 *
 * @example checkLimitDraft({ target, allowanceText: '90', mode: 'soft', extraText: '5', enabled: true }, limits)
 */
export function checkLimitDraft(
  typed: TypedLimit,
  limits: readonly Limit[],
  ignoredLimitId?: string,
): LimitDraftCheck {
  const problems = findProblems(typed, limits, ignoredLimitId);
  if (Object.keys(problems).length > 0) return { success: false, problems };
  const draft = limitDraftSchema.parse({
    target: typed.target,
    allowanceMinutes: parseTypedMinutes(typed.allowanceText),
    mode: typed.mode,
    extraMinutes: parseTypedMinutes(typed.extraText),
    enabled: typed.enabled,
  });
  return { success: true, draft };
}
