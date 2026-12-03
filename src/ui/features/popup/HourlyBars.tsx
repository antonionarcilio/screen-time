import { translate } from '@/platform/translate';
import { cn } from '@/ui/lib/utils';

const CHART_HEIGHT_PIXELS = 40;
const EMPTY_BAR_PIXELS = 2;
const AXIS_HOURS = [0, 6, 12, 18, 24];

function barHeight(milliseconds: number, largest: number): number {
  if (milliseconds <= 0 || largest <= 0) return EMPTY_BAR_PIXELS;
  return Math.max(EMPTY_BAR_PIXELS, Math.round((milliseconds / largest) * CHART_HEIGHT_PIXELS));
}

function barColor(hour: number, milliseconds: number, currentHour: number): string {
  if (hour === currentHour) return 'bg-chart-1';
  return milliseconds > 0 ? 'bg-heat-3' : 'bg-border';
}

interface HourlyBarsProps {
  hourlyMilliseconds: readonly number[];
  currentHour: number;
}

function Bars({ hourlyMilliseconds, currentHour }: HourlyBarsProps) {
  const largest = Math.max(...hourlyMilliseconds);
  return (
    <div className="flex items-end gap-[3px]" style={{ height: CHART_HEIGHT_PIXELS }}>
      {hourlyMilliseconds.map((milliseconds, hour) => (
        <div
          key={hour}
          className={cn('flex-1 rounded-[1px]', barColor(hour, milliseconds, currentHour))}
          style={{ height: barHeight(milliseconds, largest) }}
        />
      ))}
    </div>
  );
}

function HourAxis() {
  const unit = translate('durationHourUnit');
  return (
    <div className="text-muted-foreground flex justify-between text-[10px] leading-tight">
      {AXIS_HOURS.map((hour) => (
        <span key={hour}>{`${hour}${unit}`}</span>
      ))}
    </div>
  );
}

/**
 * The 24 hours of today as bars, the current hour highlighted, with a 0h to 24h axis. Drawn with
 * plain elements instead of a chart library: it is decoration for the popup, with a text label.
 *
 * @example <HourlyBars hourlyMilliseconds={overview.hourlyMilliseconds} currentHour={19} />
 */
export function HourlyBars(props: HourlyBarsProps) {
  return (
    <div role="img" aria-label={translate('popupHourlyChartLabel')} className="flex flex-col gap-1">
      <Bars {...props} />
      <HourAxis />
    </div>
  );
}
