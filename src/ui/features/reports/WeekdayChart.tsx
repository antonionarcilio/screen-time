import type { WeekdayTotal } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import { DurationBarChart } from './DurationBarChart';
import { weekdayLabel } from './weekday-labels';

/** Bar chart of time per day of the week (Sunday first), summed over the whole range. */
export function WeekdayChart({ weekdays }: { weekdays: WeekdayTotal[] }) {
  return (
    <DurationBarChart
      entries={weekdays}
      categoryKey="weekday"
      formatAxisLabel={weekdayLabel}
      accessibleName={translate('reportsWeekdayChartTitle')}
    />
  );
}
