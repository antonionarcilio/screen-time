import { findCoveringRule } from '@/core/monitoring-rules/rule-coverage';
import type { ObservedHostnameTotal } from '@/core/observation/observed-totals';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Button } from '@/ui/components/ui/button';
import { TableCell, TableRow } from '@/ui/components/ui/table';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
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
        aria-label={translate('discoverMonitorAction', [hostname])}
        aria-describedby={errorMessage ? errorId : undefined}
        onClick={() => void monitor()}
      >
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
  return <span className="text-muted-foreground text-sm">{translate(messageName)}</span>;
}

interface DiscoverRowProps {
  total: ObservedHostnameTotal;
  /** Undefined while the rules are still loading: the action waits so it never offers a duplicate. */
  rules: readonly MonitoringRule[] | undefined;
  database: ScreenTimeDatabase;
}

/** One observed site: its total and the actions available for it. */
export function DiscoverRow({ total, rules, database }: DiscoverRowProps) {
  const coveringRule = rules && findCoveringRule(rules, total.hostname);
  return (
    <TableRow>
      <TableCell>{total.hostname}</TableCell>
      <TableCell>{translateDuration(total.milliseconds)}</TableCell>
      <TableCell>
        <div className="flex flex-wrap items-start gap-2">
          {coveringRule && <AlreadyMonitored rule={coveringRule} />}
          {rules && !coveringRule && <MonitorAction hostname={total.hostname} />}
          <ExcludeSiteAction hostname={total.hostname} database={database} />
        </div>
      </TableCell>
    </TableRow>
  );
}
