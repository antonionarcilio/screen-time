import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import type { MonitoringRule, MonitoringRuleDraft } from '@/schemas/monitoring-rule';
import { checkMonitoringRuleDraft } from '@/schemas/monitoring-rule-draft-check';
import { describeDraftProblems, type RuleFormErrors } from './describe-draft-problems';

export interface RuleFormOptions {
  rules: readonly MonitoringRule[];
  initialValues: { hostnamePattern: string; displayName: string; enabled: boolean };
  ignoredRuleId?: string;
  onSubmit: (draft: MonitoringRuleDraft) => Promise<void>;
}

/** State and submit flow of the add/edit form: validate, show field errors, or save. */
export function useRuleForm(options: RuleFormOptions) {
  const [hostnamePattern, setHostnamePattern] = useState(options.initialValues.hostnamePattern);
  const [displayName, setDisplayName] = useState(options.initialValues.displayName);
  const [errors, setErrors] = useState<RuleFormErrors>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    const typed = { hostnamePattern, displayName, enabled: options.initialValues.enabled };
    const check = checkMonitoringRuleDraft(typed, options.rules, options.ignoredRuleId);
    if (!check.success) return setErrors(describeDraftProblems(check.problems, typed));
    try {
      await options.onSubmit(check.draft);
      setErrors({});
      setHostnamePattern(options.initialValues.hostnamePattern);
      setDisplayName(options.initialValues.displayName);
    } catch (error) {
      setErrors({ form: translate('monitoredSitesSaveFailed', [(error as Error).message]) });
    }
  }

  return { hostnamePattern, setHostnamePattern, displayName, setDisplayName, errors, submit };
}
