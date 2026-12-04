import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import {
  DEFAULT_EXTRA_MINUTES,
  DEFAULT_WARNING_MINUTES,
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

interface InitialFields {
  targetChoice: string;
  targetKind: LimitTarget['kind'];
  allowanceText: string;
  mode: LimitMode;
  extraText: string;
  warningText: string;
}

// An empty add form starts with the defaults; a limit saved before the warning minutes existed
// starts with that field blank, which keeps its default 80% warning.
function initialFields(limit: Limit | undefined): InitialFields {
  return {
    targetChoice: encodeTargetChoice(limit?.target ?? null),
    targetKind: limit?.target.kind ?? 'rule',
    allowanceText: String(limit?.allowanceMinutes ?? ''),
    mode: limit?.mode ?? 'soft',
    extraText: String(limit?.extraMinutes ?? DEFAULT_EXTRA_MINUTES),
    warningText: limit ? String(limit.warningMinutes ?? '') : String(DEFAULT_WARNING_MINUTES),
  };
}

function useLimitFields(initialLimit: Limit | undefined) {
  const initial = initialFields(initialLimit);
  const [fields, setFields] = useState(initial);
  const setter =
    <Key extends keyof InitialFields>(key: Key) =>
    (value: InitialFields[Key]) =>
      setFields((current) => ({ ...current, [key]: value }));
  return {
    ...fields,
    setTargetChoice: setter('targetChoice'),
    setAllowanceText: setter('allowanceText'),
    setMode: setter('mode'),
    setExtraText: setter('extraText'),
    setWarningText: setter('warningText'),
    // Changing what the limit applies to (site or category) drops the choice made for the other kind.
    chooseTargetKind: (targetKind: LimitTarget['kind']) =>
      setFields((current) => ({ ...current, targetKind, targetChoice: '' })),
    reset: () => setFields(initial),
  };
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
