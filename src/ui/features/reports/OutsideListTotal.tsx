import { translate } from '@/platform/translate';
import type { ReportRange } from '@/core/reporting/report-range';
import type { ScreenTimeDatabase } from '@/storage/database';
import { formatClockDuration } from '@/core/reporting/format-duration';
import { useSettings } from '@/ui/hooks/use-settings';
import { useOutsideListTotal } from './use-outside-list-total';

interface OutsideListTotalProps {
  database: ScreenTimeDatabase;
  range: ReportRange;
}

function useModeIsOn(): boolean {
  const settingsState = useSettings();
  return settingsState.status === 'ready' && settingsState.settings.monitoringMode === 'all';
}

function OutsideListBody({ milliseconds, modeIsOn }: { milliseconds: number; modeIsOn: boolean }) {
  return (
    <div
      className="bg-card flex flex-col gap-1 rounded-[10px] border px-5 py-3"
      data-testid="outside-list-total"
    >
      <p>
        <span className="text-muted-foreground text-sm">
          {translate('reportsOutsideListLabel')}:{' '}
        </span>
        <strong className="tabular-nums">{formatClockDuration(milliseconds)}</strong>
      </p>
      {!modeIsOn && (
        <p className="text-muted-foreground text-xs">{translate('reportsOutsideListModeOff')}</p>
      )}
    </div>
  );
}

/**
 * One line with the time observed on sites outside the monitored list over the report's range.
 * Hidden when nothing was observed (mode on or off: an empty line would only add clutter). When
 * the mode is off but kept data exists, the total is shown with a note that it is not growing.
 * It never feeds any other number on the page.
 *
 * @example <OutsideListTotal database={database} range={{ firstDay: '2026-03-09', lastDay: '2026-03-15' }} />
 */
export function OutsideListTotal({ database, range }: OutsideListTotalProps) {
  const state = useOutsideListTotal(database, range);
  const modeIsOn = useModeIsOn();
  if (state.status !== 'ready' || state.milliseconds === 0) return null;
  return <OutsideListBody milliseconds={state.milliseconds} modeIsOn={modeIsOn} />;
}
