import type { DayTotal } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import { DurationBarChart } from './DurationBarChart';

// "2026-03-09" -> "03-09": the year is implied by the range and would crowd the axis.
const shortDay = (day: string | number) => String(day).slice(5);

/** Bar chart with one bar per day of the range (empty days included). */
export function DailyChart({ days }: { days: DayTotal[] }) {
  return (
    <DurationBarChart
      entries={days}
      categoryKey="day"
      formatAxisLabel={shortDay}
      formatTooltipLabel={String}
      accessibleName={translate('reportsChartTitle')}
    />
  );
}
