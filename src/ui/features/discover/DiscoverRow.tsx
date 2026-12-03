import { CheckIcon, EyeIcon, GlobeIcon } from 'lucide-react';
import { findCoveringRule } from '@/core/monitoring-rules/rule-coverage';
import type { ObservedHostnameTotal } from '@/core/observation/observed-totals';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Button } from '@/ui/components/ui/button';
import { TableCell, TableRow } from '@/ui/components/ui/table';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { cn } from '@/ui/lib/utils';
import { translateDuration } from '@/ui/lib/translate-duration';
import { ExcludeSiteAction } from './ExcludeSiteAction';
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

// A paused rule still owns the site, so the state is "already monitored" either way; the paused
// variant tells the user why no time is being counted yet.
function AlreadyMonitored({ rule }: { rule: MonitoringRule }) {
  const messageName = rule.enabled ? 'discoverAlreadyMonitored' : 'discoverAlreadyMonitoredPaused';
  return (
    <span className="text-muted-foreground flex items-center gap-2 text-xs">
      <CheckIcon className="size-[13px]" aria-hidden="true" />
      {translate(messageName)}
    </span>
  );
}

interface DiscoverRowProps {
  total: ObservedHostnameTotal;
  /** Undefined while the rules are still loading: the action waits so it never offers a duplicate. */
  rules: readonly MonitoringRule[] | undefined;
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

/** One observed site: its total and the actions available for it. */
export function DiscoverRow({ total, rules, database }: DiscoverRowProps) {
  const coveringRule = rules && findCoveringRule(rules, total.hostname);
  return (
    <TableRow className={cn('min-h-[52px]', coveringRule && 'opacity-55')}>
      <SiteCell hostname={total.hostname} />
      <TableCell className="text-muted-foreground px-0">
        {translateDuration(total.milliseconds)}
      </TableCell>
      <TableCell className="px-0 last:pr-4">
        <div className="flex flex-wrap items-start gap-2">
          {coveringRule && <AlreadyMonitored rule={coveringRule} />}
          {rules && !coveringRule && <MonitorAction hostname={total.hostname} />}
          <ExcludeSiteAction hostname={total.hostname} database={database} />
        </div>
      </TableCell>
    </TableRow>
  );
}
