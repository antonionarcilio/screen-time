import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule, MonitoringRuleDraft } from '@/schemas/monitoring-rule';
import { checkMonitoringRuleDraft } from '@/schemas/monitoring-rule-draft-check';
import { describeDraftProblems, type RuleFormErrors } from './describe-draft-problems';

export interface RuleFormOptions {
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  initialValues: {
    hostnamePattern: string;
    displayName: string;
    enabled: boolean;
    categoryId?: string;
  };
  ignoredRuleId?: string;
  onSubmit: (draft: MonitoringRuleDraft) => Promise<void>;
}

// '' is the select's "uncategorized" value. A reference to a deleted category also reads as
// uncategorized, so saving the form drops the stale id.
function initialCategoryChoice(options: RuleFormOptions): string {
  const { categoryId } = options.initialValues;
  return options.categories.some((category) => category.id === categoryId) ? categoryId! : '';
}

function toTypedDraft(
  options: RuleFormOptions,
  fields: { hostnamePattern: string; displayName: string; categoryChoice: string },
) {
  return {
    hostnamePattern: fields.hostnamePattern,
    displayName: fields.displayName,
    enabled: options.initialValues.enabled,
    categoryId: fields.categoryChoice === '' ? undefined : fields.categoryChoice,
  };
}

function useRuleFields(options: RuleFormOptions) {
  const [hostnamePattern, setHostnamePattern] = useState(options.initialValues.hostnamePattern);
  const [displayName, setDisplayName] = useState(options.initialValues.displayName);
  const [categoryChoice, setCategoryChoice] = useState(() => initialCategoryChoice(options));
  const reset = () => {
    setHostnamePattern(options.initialValues.hostnamePattern);
    setDisplayName(options.initialValues.displayName);
    setCategoryChoice(initialCategoryChoice(options));
  };
  const typed = toTypedDraft(options, { hostnamePattern, displayName, categoryChoice });
  const setters = { setHostnamePattern, setDisplayName, setCategoryChoice };
  return { hostnamePattern, displayName, categoryChoice, ...setters, typed, reset };
}

/** State and submit flow of the add/edit form: validate, show field errors, or save. */
export function useRuleForm(options: RuleFormOptions) {
  const { typed, reset, ...fields } = useRuleFields(options);
  const [errors, setErrors] = useState<RuleFormErrors>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkMonitoringRuleDraft(typed, options.rules, options.ignoredRuleId);
    if (!check.success) return setErrors(describeDraftProblems(check.problems, typed));
    try {
      await options.onSubmit(check.draft);
      setErrors({});
      reset();
    } catch (error) {
      setErrors({ form: translate('monitoredSitesSaveFailed', [(error as Error).message]) });
    }
  }

  return { ...fields, errors, submit };
}
