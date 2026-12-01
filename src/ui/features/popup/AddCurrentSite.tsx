import { useState } from 'react';
import { chooseRuleDisplayName } from '@/core/display-name-suggestion/choose-rule-display-name';
import { isKnownSite } from '@/core/display-name-suggestion/suggest-display-name';
import { findMatchingRule } from '@/core/monitoring-rules/matching';
import { readCurrentTabTitle } from '@/platform/active-tab';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { Button } from '@/ui/components/ui/button';
import { useCurrentSiteHostname } from '@/ui/hooks/use-current-site-hostname';

function isCoveredByRule(rules: readonly MonitoringRule[], hostname: string): boolean {
  // Paused rules count too: adding the same pattern again would be rejected as a duplicate.
  const everyRuleEnabled = rules.map((rule) => ({ ...rule, enabled: true }));
  return findMatchingRule(everyRuleEnabled, hostname) !== undefined;
}

// The tab title is read here, at click time, and only when the dictionary does not know the site.
async function nameRuleFor(hostname: string): Promise<string> {
  const tabTitle = isKnownSite(hostname) ? undefined : await readCurrentTabTitle();
  return chooseRuleDisplayName(hostname, tabTitle);
}

function useAddSite(hostname: string | null) {
  const [failure, setFailure] = useState<string | null>(null);
  const addSite = () => {
    if (hostname === null) return Promise.resolve();
    return nameRuleFor(hostname)
      .then((displayName) =>
        addMonitoringRule({ hostnamePattern: hostname, displayName, enabled: true }),
      )
      .then(
        () => setFailure(null),
        (error: Error) =>
          setFailure(translate('popupAddCurrentSiteFailed', [hostname, error.message])),
      );
  };
  return { failure, addSite };
}

/**
 * Offers to monitor the site of the active tab. Hidden when the tab cannot be monitored or a rule
 * (enabled or paused) already covers it, so it can never create a duplicate.
 */
export function AddCurrentSite({ rules }: { rules: readonly MonitoringRule[] }) {
  const hostname = useCurrentSiteHostname();
  const { failure, addSite } = useAddSite(hostname);
  if (hostname === null || isCoveredByRule(rules, hostname)) return null;
  return (
    <div className="flex flex-col gap-2">
      <Button onClick={() => void addSite()}>{translate('popupAddCurrentSite', [hostname])}</Button>
      {failure && (
        <p role="alert" className="text-destructive text-sm">
          {failure}
        </p>
      )}
    </div>
  );
}
