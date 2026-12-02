import { useMemo } from 'react';
import type { ObservedHostnameTotal } from '@/core/observation/observed-totals';
import { translate } from '@/platform/translate';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/ui/table';
import { translateDuration } from '@/ui/lib/translate-duration';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { ExcludeSiteAction } from './ExcludeSiteAction';
import { useObservedTotals, type ObservedTotalsState } from '@/ui/hooks/use-observed-totals';
import { useSettings } from '@/ui/hooks/use-settings';

interface ObservedTableProps {
  totals: readonly ObservedHostnameTotal[];
  database: ScreenTimeDatabase;
}

function ObservedRow(props: { total: ObservedHostnameTotal; database: ScreenTimeDatabase }) {
  const { hostname, milliseconds } = props.total;
  return (
    <TableRow>
      <TableCell>{hostname}</TableCell>
      <TableCell>{translateDuration(milliseconds)}</TableCell>
      <TableCell>
        <ExcludeSiteAction hostname={hostname} database={props.database} />
      </TableCell>
    </TableRow>
  );
}

function ObservedTable({ totals, database }: ObservedTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{translate('discoverColumnSite')}</TableHead>
          <TableHead>{translate('discoverColumnTime')}</TableHead>
          <TableHead>{translate('discoverColumnActions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {totals.map((total) => (
          <ObservedRow key={total.hostname} total={total} database={database} />
        ))}
      </TableBody>
    </Table>
  );
}

function ModeOffNotice() {
  return (
    <p role="status" className="text-sm">
      {translate('discoverModeOff')}
    </p>
  );
}

// With the mode off and nothing kept, the off explanation says it all: no second, redundant message.
interface ObservedListProps {
  state: ObservedTotalsState;
  modeIsOff: boolean;
  database: ScreenTimeDatabase;
}

function ObservedList({ state, modeIsOff, database }: ObservedListProps) {
  if (state.status === 'loading') return <p>{translate('discoverLoading')}</p>;
  if (state.status === 'failed') {
    return (
      <FieldError
        id="discover-load-error"
        message={translate('discoverLoadFailed', [state.detail])}
      />
    );
  }
  if (state.totals.length === 0) {
    if (modeIsOff) return null;
    return <p className="text-muted-foreground text-sm">{translate('discoverEmpty')}</p>;
  }
  return <ObservedTable totals={state.totals} database={database} />;
}

function useModeIsOff(): boolean {
  const settingsState = useSettings();
  return settingsState.status === 'ready' && settingsState.settings.monitoringMode !== 'all';
}

/**
 * Options page section that lists the sites observed outside the monitored list, largest total
 * first. Read-only for now: it shows totals only, never when or which address.
 */
export function DiscoverSection({ database }: { database?: ScreenTimeDatabase }) {
  const activeDatabase = useMemo(() => database ?? openScreenTimeDatabase(), [database]);
  const state = useObservedTotals(activeDatabase);
  const modeIsOff = useModeIsOff();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate('discoverTitle')}</CardTitle>
        <CardDescription>{translate('discoverDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {modeIsOff && <ModeOffNotice />}
        <ObservedList state={state} modeIsOff={modeIsOff} database={activeDatabase} />
      </CardContent>
    </Card>
  );
}
