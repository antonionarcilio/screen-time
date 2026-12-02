import { useState } from 'react';
import { suggestDisplayName } from '@/core/display-name-suggestion/suggest-display-name';
import { translate } from '@/platform/translate';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';

/**
 * Creates the monitoring rule for an observed hostname: the hostname is the pattern, the name is
 * the suggestion, and the rule starts enabled. The observed buckets are never touched, so the
 * totals already recorded stay as they were. A rejected rule is reported as a message that names
 * the hostname and carries the repository's own value-and-shape detail.
 *
 * @example const { monitor, errorMessage } = useMonitorSite('reddit.com')
 */
export function useMonitorSite(hostname: string) {
  const [errorMessage, setErrorMessage] = useState<string>();
  const monitor = async () => {
    setErrorMessage(undefined);
    try {
      const displayName = suggestDisplayName(hostname);
      await addMonitoringRule({ hostnamePattern: hostname, displayName, enabled: true });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setErrorMessage(translate('discoverMonitorFailed', [hostname, detail]));
    }
  };
  return { monitor, errorMessage };
}
