import { useState } from 'react';
import { chooseRuleDisplayName } from '@/core/display-name-suggestion/choose-rule-display-name';
import { isKnownSite } from '@/core/display-name-suggestion/suggest-display-name';
import { findMatchingRule } from '@/core/monitoring-rules/matching';
import { readCurrentTabTitle } from '@/platform/active-tab';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { Button } from '@/ui/components/ui/button';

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

function useAddSite(hostname: string) {
  const [failure, setFailure] = useState<string | null>(null);
  const addSite = () => {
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

interface AddCurrentSiteProps {
  hostname: string;
  rules: readonly MonitoringRule[];
}

/**
 * Offers to monitor the site of the active tab (`hostname`, already read from it). Hidden when a
 * rule (enabled or paused) already covers it, so it can never create a duplicate.
 *
 * @example <AddCurrentSite hostname="facebook.com" rules={rules} />
 */
export function AddCurrentSite({ hostname, rules }: AddCurrentSiteProps) {
  const { failure, addSite } = useAddSite(hostname);
  if (isCoveredByRule(rules, hostname)) return null;
  return (
    <div className="flex flex-col gap-2">
      <Button className="h-[34px]" onClick={() => void addSite()}>
        {translate('popupAddCurrentSite')}
      </Button>
      {failure && (
        <p role="alert" className="text-destructive text-sm">
          {failure}
        </p>
      )}
    </div>
  );
}
