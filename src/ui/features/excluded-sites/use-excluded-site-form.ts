import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import { checkExcludedHostname } from '@/schemas/excluded-hostname-draft-check';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { addExcludedHostname } from '@/storage/exclusion-list-repository';
import { describeExclusionProblem } from './describe-exclusion-problem';

/** State and submit flow of the add form: check against the list and the rules, then save. */
export function useExcludedSiteForm(
  excludedHostnames: readonly string[],
  rules: readonly MonitoringRule[],
) {
  const [hostname, setHostname] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkExcludedHostname(hostname, excludedHostnames, rules);
    if (!check.success) return setErrorMessage(describeExclusionProblem(check, hostname));
    try {
      await addExcludedHostname(hostname);
      setErrorMessage(undefined);
      setHostname('');
    } catch (error) {
      setErrorMessage(translate('excludedSitesSaveFailed', [(error as Error).message]));
    }
  }

  return { hostname, setHostname, errorMessage, submit };
}
