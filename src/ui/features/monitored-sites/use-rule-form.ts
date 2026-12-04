import { useState, type FormEvent } from 'react';
import { displayNameOrHostname } from '@/core/monitoring-rules/display-name-fallback';
import { suggestDisplayName } from '@/core/display-name-suggestion/suggest-display-name';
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
  /** Fills the display name from the hostname until the user edits the name (new rules only). */
  autofillDisplayName?: boolean;
  onSubmit: (draft: MonitoringRuleDraft) => Promise<void>;
}

// '' is the select's "uncategorized" value. A reference to a deleted category also reads as
// uncategorized, so saving the form drops the stale id.
function initialCategoryChoice(options: RuleFormOptions): string {
  const { categoryId } = options.initialValues;
  return options.categories.some((category) => category.id === categoryId) ? categoryId! : '';
}

function toTypedDraft(fields: {
  hostnamePattern: string;
  displayName: string;
  categoryChoice: string;
  enabled: boolean;
}) {
  return {
    hostnamePattern: fields.hostnamePattern,
    displayName: displayNameOrHostname(fields.displayName, fields.hostnamePattern),
    enabled: fields.enabled,
    categoryId: fields.categoryChoice === '' ? undefined : fields.categoryChoice,
  };
}

// The first manual edit of the name ends the autofill for the rest of the form session, so the
// user's own text is never overwritten. Resetting after a save starts a new session.
function useDisplayNameField(options: RuleFormOptions) {
  const [displayName, setDisplayNameValue] = useState(options.initialValues.displayName);
  const [isEditedByUser, setIsEditedByUser] = useState(false);
  const setDisplayName = (value: string) => {
    setIsEditedByUser(true);
    setDisplayNameValue(value);
  };
  const followHostname = (hostname: string) => {
    if (options.autofillDisplayName && !isEditedByUser) {
      setDisplayNameValue(suggestDisplayName(hostname));
    }
  };
  const reset = () => {
    setDisplayNameValue(options.initialValues.displayName);
    setIsEditedByUser(false);
  };
  return { displayName, setDisplayName, followHostname, resetDisplayName: reset };
}

// Category and the monitoring switch: plain values with no coupling to the other fields.
function useChoiceFields(options: RuleFormOptions) {
  const [categoryChoice, setCategoryChoice] = useState(() => initialCategoryChoice(options));
  const [enabled, setEnabled] = useState(options.initialValues.enabled);
  const reset = () => {
    setCategoryChoice(initialCategoryChoice(options));
    setEnabled(options.initialValues.enabled);
  };
  return { categoryChoice, setCategoryChoice, enabled, setEnabled, resetChoices: reset };
}

function useHostnameField(options: RuleFormOptions, followHostname: (hostname: string) => void) {
  const [hostnamePattern, setHostnamePatternValue] = useState(
    options.initialValues.hostnamePattern,
  );
  const setHostnamePattern = (value: string) => {
    setHostnamePatternValue(value);
    followHostname(value);
  };
  const resetHostname = () => setHostnamePatternValue(options.initialValues.hostnamePattern);
  return { hostnamePattern, setHostnamePattern, resetHostname };
}

function useRuleFields(options: RuleFormOptions) {
  const choices = useChoiceFields(options);
  const name = useDisplayNameField(options);
  const host = useHostnameField(options, name.followHostname);
  const reset = () => {
    host.resetHostname();
    choices.resetChoices();
    name.resetDisplayName();
  };
  const typed = toTypedDraft({ ...host, ...name, ...choices });
  return { ...host, ...name, ...choices, typed, reset };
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
