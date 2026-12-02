import { useMemo, useState } from 'react';
import type { ObservedPeriod } from '@/core/observation/observed-period';
import { readLocalTimeZone } from '@/platform/time-zone';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { useObservedTotals, type ObservedTotalsState } from '@/ui/hooks/use-observed-totals';
import { useMonitoringRules } from '@/ui/hooks/use-monitoring-rules';
import { useSettings } from '@/ui/hooks/use-settings';
import { DiscoverPeriodSelect } from './DiscoverPeriodSelect';
import { DiscoverTable } from './DiscoverTable';

function ModeOffNotice() {
  return (
    <p role="status" className="text-sm">
      {translate('discoverModeOff')}
    </p>
  );
}

function LoadFailure({ detail }: { detail: string }) {
  return (
    <FieldError id="discover-load-error" message={translate('discoverLoadFailed', [detail])} />
  );
}

function EmptyNotice({ period }: { period: ObservedPeriod }) {
  const messageName = period === 'retained' ? 'discoverEmpty' : 'discoverEmptyPeriod';
  return <p className="text-muted-foreground text-sm">{translate(messageName)}</p>;
}

// With the mode off and nothing kept, the off explanation says it all: no second, redundant message.
function ObservedList(props: {
  state: ObservedTotalsState;
  modeIsOff: boolean;
  period: ObservedPeriod;
  rules: readonly MonitoringRule[] | undefined;
  database: ScreenTimeDatabase;
}) {
  const { state, modeIsOff, period, rules, database } = props;
  if (state.status === 'loading') return <p>{translate('discoverLoading')}</p>;
  if (state.status === 'failed') return <LoadFailure detail={state.detail} />;
  if (state.totals.length === 0) return modeIsOff ? null : <EmptyNotice period={period} />;
  return <DiscoverTable totals={state.totals} rules={rules} database={database} />;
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

function useDiscoverView({ database, period, readNow, timeZone }: DiscoverViewOptions) {
  const activeDatabase = useMemo(() => database ?? openScreenTimeDatabase(), [database]);
  const zone = timeZone ?? readLocalTimeZone();
  const state = useObservedTotals(activeDatabase, { period, readNow, timeZone: zone });
  const rulesState = useMonitoringRules();
  const rules = rulesState.status === 'ready' ? rulesState.rules : undefined;
  return { state, rules, database: activeDatabase, modeIsOff: useModeIsOff() };
}

interface DiscoverSectionProps {
  database?: ScreenTimeDatabase;
  /** Clock and zone are injectable so the day boundaries of "last N days" can be tested. */
  readNow?: () => number;
  timeZone?: string;
}

/**
 * Options page section that lists the sites observed outside the monitored list over a chosen
 * period (default: everything still retained, so the tab shows all it holds until the user narrows
 * it), largest first, with a Monitor action per site. Shows totals only, never when or which address.
 */
export function DiscoverSection({ database, readNow = Date.now, timeZone }: DiscoverSectionProps) {
  const [period, setPeriod] = useState<ObservedPeriod>('retained');
  const view = useDiscoverView({ database, period, readNow, timeZone });
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate('discoverTitle')}</CardTitle>
        <CardDescription>{translate('discoverDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {view.modeIsOff && <ModeOffNotice />}
        <DiscoverPeriodSelect period={period} onChange={setPeriod} />
        <ObservedList {...view} period={period} />
      </CardContent>
    </Card>
  );
}
