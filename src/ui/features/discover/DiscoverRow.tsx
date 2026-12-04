import { CheckIcon, EyeIcon, GlobeIcon } from 'lucide-react';
import { hostnameMatchesPattern } from '@/core/monitoring-rules/matching';
import { findCoveringRule } from '@/core/monitoring-rules/rule-coverage';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import type { DiscoverSite } from '@/storage/discover-query';
import { Button } from '@/ui/components/ui/button';
import { TableCell, TableRow } from '@/ui/components/ui/table';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { cn } from '@/ui/lib/utils';
import { translateDuration } from '@/ui/lib/translate-duration';
import { ExcludeSiteAction } from './ExcludeSiteAction';
import { DiscoverVariationCell } from './DiscoverVariationCell';
import { useMonitorSite } from './use-monitor-site';

function MonitorAction({ hostname }: { hostname: string }) {
  const { monitor, errorMessage } = useMonitorSite(hostname);
  const errorId = `discover-monitor-error-${hostname}`;
  return (
    <div className="flex flex-col gap-1.5">
      <Button
        variant="outline"
        size="sm"
        className="text-[13px]"
        aria-label={translate('discoverMonitorAction', [hostname])}
        aria-describedby={errorMessage ? errorId : undefined}
        onClick={() => void monitor()}
      >
        <EyeIcon aria-hidden="true" />
        {translate('discoverMonitorButton')}
      </Button>
      <FieldError id={errorId} message={errorMessage} />
    </div>
  );
}

function RowState({ messageName }: { messageName: string }) {
  return (
    <span className="text-muted-foreground flex items-center gap-2 text-xs">
      <CheckIcon className="size-[13px]" aria-hidden="true" />
      {translate(messageName)}
    </span>
  );
}

// A paused rule still owns the site, so the state is "already monitored" either way; the paused
// variant tells the user why no time is being counted yet.
function monitoredMessageName(rule: MonitoringRule): string {
  return rule.enabled ? 'discoverAlreadyMonitored' : 'discoverAlreadyMonitoredPaused';
}

interface DiscoverRowProps {
  site: DiscoverSite;
  /** Undefined while the rules are still loading: the action waits so it never offers a duplicate. */
  rules: readonly MonitoringRule[] | undefined;
  /** Undefined while the exclusion list is loading, for the same reason. */
  excludedHostnames: readonly string[] | undefined;
  database: ScreenTimeDatabase;
}

function SiteCell({ hostname }: { hostname: string }) {
  return (
    <TableCell className="px-0 first:pl-4">
      <div className="flex items-center gap-2.5">
        <span className="bg-muted text-muted-foreground flex size-[22px] items-center justify-center rounded-md">
          <GlobeIcon className="size-3" aria-hidden="true" />
        </span>
        <span>{hostname}</span>
      </div>
    </TableCell>
  );
}

// Time recorded before a site was excluded stays until deleted, so an excluded site can still be
// listed; it only reads as a state, with no action left to take.
function isExcluded(hostname: string, excludedHostnames: readonly string[] | undefined): boolean {
  return excludedHostnames?.some((pattern) => hostnameMatchesPattern(hostname, pattern)) ?? false;
}

// The message of the state that replaces the actions (already monitored, already excluded), if any.
function findRowStateMessage(props: DiscoverRowProps): string | undefined {
  const { rules, excludedHostnames, site } = props;
  const coveringRule = rules && findCoveringRule(rules, site.hostname);
  if (coveringRule) return monitoredMessageName(coveringRule);
  return isExcluded(site.hostname, excludedHostnames) ? 'discoverAlreadyExcluded' : undefined;
}

function RowActions(props: DiscoverRowProps) {
  const { site, rules, excludedHostnames, database } = props;
  const stateMessage = findRowStateMessage(props);
  if (stateMessage) return <RowState messageName={stateMessage} />;
  if (!rules || !excludedHostnames) return null;
  return (
    <>
      <MonitorAction hostname={site.hostname} />
      <ExcludeSiteAction hostname={site.hostname} database={database} />
    </>
  );
}

/** One observed site: its total, weekly change and the actions (or the state) available for it. */
export function DiscoverRow(props: DiscoverRowProps) {
  const { site } = props;
  return (
    <TableRow className={cn('min-h-[52px]', findRowStateMessage(props) && 'opacity-55')}>
      <SiteCell hostname={site.hostname} />
      <TableCell className="text-muted-foreground px-0">
        {translateDuration(site.milliseconds)}
      </TableCell>
      <DiscoverVariationCell variation={site.variation} />
      <TableCell className="px-0 last:pr-4">
        <div className="flex flex-wrap items-start gap-2">
          <RowActions {...props} />
        </div>
      </TableCell>
    </TableRow>
  );
}
