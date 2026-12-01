import type { HourTotal } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import { DurationBarChart } from './DurationBarChart';

const hourLabel = (hour: string | number) => `${hour}${translate('durationHourUnit')}`;

/** Bar chart of time per local hour of day (24 bars, quiet hours included). */
export function HourOfDayChart({ hours }: { hours: HourTotal[] }) {
  return (
    <DurationBarChart
      entries={hours}
      categoryKey="hour"
      formatAxisLabel={hourLabel}
      accessibleName={translate('reportsHourChartTitle')}
    />
  );
}
