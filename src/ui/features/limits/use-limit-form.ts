import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import {
  DEFAULT_EXTRA_MINUTES,
  type Limit,
  type LimitDraft,
  type LimitMode,
  type LimitTarget,
} from '@/schemas/limit';
import {
  checkLimitDraft,
  type LimitDraftProblems,
  type TypedLimit,
} from '@/schemas/limit-draft-check';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { describeLimitProblems, type LimitFormErrors } from './describe-limit-problems';
import { decodeTargetChoice, encodeTargetChoice, findTargetName } from './limit-target-choice';

export interface LimitFormOptions {
  limits: readonly Limit[];
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  /** What the form starts with and returns to after a save; an empty add form uses the defaults. */
  initialLimit?: Limit;
  onSubmit: (draft: LimitDraft) => Promise<void>;
}

function useLimitFields(initialLimit: Limit | undefined) {
  const [targetChoice, setTargetChoice] = useState(
    encodeTargetChoice(initialLimit?.target ?? null),
  );
  const [allowanceText, setAllowanceText] = useState(String(initialLimit?.allowanceMinutes ?? ''));
  const [mode, setMode] = useState<LimitMode>(initialLimit?.mode ?? 'soft');
  const [extraText, setExtraText] = useState(
    String(initialLimit?.extraMinutes ?? DEFAULT_EXTRA_MINUTES),
  );
  const reset = () => {
    setTargetChoice(encodeTargetChoice(initialLimit?.target ?? null));
    setAllowanceText(String(initialLimit?.allowanceMinutes ?? ''));
    setMode(initialLimit?.mode ?? 'soft');
    setExtraText(String(initialLimit?.extraMinutes ?? DEFAULT_EXTRA_MINUTES));
  };
  const setters = { setTargetChoice, setAllowanceText, setMode, setExtraText };
  return { targetChoice, allowanceText, mode, extraText, ...setters, reset };
}

function readTargetName(target: LimitTarget | null, options: LimitFormOptions): string {
  if (target === null) return '';
  return findTargetName(target, options.rules, options.categories) ?? '';
}

function describeCheckProblems(
  check: { problems: LimitDraftProblems },
  typed: TypedLimit,
  options: LimitFormOptions,
) {
  const targetName = readTargetName(typed.target, options);
  return describeLimitProblems(check.problems, { ...typed, targetName });
}

function useSaveFlow(options: LimitFormOptions, reset: () => void) {
  const [errors, setErrors] = useState<LimitFormErrors>({});
  async function save(draft: LimitDraft) {
    try {
      await options.onSubmit(draft);
      setErrors({});
      reset();
    } catch (error) {
      setErrors({ form: translate('limitsSaveFailed', [(error as Error).message]) });
    }
  }
  return { errors, setErrors, save };
}

/** State and submit flow of the add/edit limit form: validate, show field errors, or save. */
export function useLimitForm(options: LimitFormOptions) {
  const { reset, ...fields } = useLimitFields(options.initialLimit);
  const { errors, setErrors, save } = useSaveFlow(options, reset);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const enabled = options.initialLimit?.enabled ?? true;
    const target = decodeTargetChoice(fields.targetChoice);
    const typed: TypedLimit = { ...fields, target, enabled };
    const check = checkLimitDraft(typed, options.limits, options.initialLimit?.id);
    if (!check.success) return setErrors(describeCheckProblems(check, typed, options));
    await save(check.draft);
  }

  return { ...fields, errors, submit };
}
