import { useMemo, useState } from 'react';
import type { ObservedPeriod } from '@/core/observation/observed-period';
import { readLocalTimeZone } from '@/platform/time-zone';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { useDiscoverView, type DiscoverViewState } from '@/ui/hooks/use-discover-view';
import { useExcludedHostnames } from '@/ui/hooks/use-excluded-hostnames';
import { useMonitoringRules } from '@/ui/hooks/use-monitoring-rules';
import { useSettings } from '@/ui/hooks/use-settings';
import { DiscoverEmptyState } from './DiscoverEmptyState';
import { DiscoverModeOffNotice } from './DiscoverModeOffNotice';
import { DiscoverPeriodSelect } from './DiscoverPeriodSelect';
import { DiscoverSummary } from './DiscoverSummary';
import { DiscoverTable } from './DiscoverTable';

function LoadFailure({ detail }: { detail: string }) {
  return (
    <FieldError id="discover-load-error" message={translate('discoverLoadFailed', [detail])} />
  );
}

interface ObservedListProps {
  state: DiscoverViewState;
  modeIsOff: boolean;
  period: ObservedPeriod;
  rules: readonly MonitoringRule[] | undefined;
  excludedHostnames: readonly string[] | undefined;
  database: ScreenTimeDatabase;
}

function SitesWithSummary({
  state,
  period,
  rules,
  excludedHostnames,
  database,
}: ObservedListProps) {
  if (state.status !== 'ready') return null;
  return (
    <>
      <DiscoverSummary summary={state.view.summary} period={period} />
      <DiscoverTable
        sites={state.view.sites}
        rules={rules}
        excludedHostnames={excludedHostnames}
        database={database}
      />
    </>
  );
}

// With the mode off and nothing kept, the off explanation says it all: no second, redundant message.
function ObservedList(props: ObservedListProps) {
  const { state, modeIsOff, period } = props;
  if (state.status === 'loading') return <p>{translate('discoverLoading')}</p>;
  if (state.status === 'failed') return <LoadFailure detail={state.detail} />;
  if (state.view.sites.length > 0) return <SitesWithSummary {...props} />;
  return modeIsOff ? null : <DiscoverEmptyState period={period} />;
}

function useModeIsOff(): boolean {
  const settingsState = useSettings();
  return settingsState.status === 'ready' && settingsState.settings.monitoringMode !== 'all';
}

interface DiscoverViewOptions {
  database?: ScreenTimeDatabase;
  period: ObservedPeriod;
  readNow: () => number;
  timeZone?: string;
}

function useDiscoverSectionView({ database, period, readNow, timeZone }: DiscoverViewOptions) {
  const activeDatabase = useMemo(() => database ?? openScreenTimeDatabase(), [database]);
  const zone = timeZone ?? readLocalTimeZone();
  const state = useDiscoverView(activeDatabase, { period, readNow, timeZone: zone });
  const rulesState = useMonitoringRules();
  const rules = rulesState.status === 'ready' ? rulesState.rules : undefined;
  const excludedState = useExcludedHostnames();
  const excludedHostnames = excludedState.status === 'ready' ? excludedState.hostnames : undefined;
  return { state, rules, excludedHostnames, database: activeDatabase, modeIsOff: useModeIsOff() };
}

interface DiscoverSectionProps {
  database?: ScreenTimeDatabase;
  /** Clock and zone are injectable so the day boundaries of "last N days" can be tested. */
  readNow?: () => number;
  timeZone?: string;
}

/**
 * Options page section that lists the sites observed outside the monitored list over a chosen
 * period (default: this week, as in the prototype), largest first, with a Monitor action per site. Shows totals only, never when or which address.
 */
export function DiscoverSection({ database, readNow = Date.now, timeZone }: DiscoverSectionProps) {
  const [period, setPeriod] = useState<ObservedPeriod>('thisWeek');
  const view = useDiscoverSectionView({ database, period, readNow, timeZone });
  return (
    <div className="flex flex-col gap-5">
      {view.modeIsOff && <DiscoverModeOffNotice />}
      <DiscoverPeriodSelect period={period} onChange={setPeriod} />
      <ObservedList {...view} period={period} />
    </div>
  );
}
