import type { HeatmapCell, HeatmapDay, HeatmapPeak } from '@/core/reporting/weekly-heatmap';
import { translate } from '@/platform/translate';
import { formatClockDuration } from '@/core/reporting/format-duration';
import { weekdayLabel } from './weekday-labels';

/** "00" to "23": the column header of an hour. */
export function hourHeaderLabel(hour: number): string {
  return String(hour).padStart(2, '0');
}

function hourStartLabel(hour: number): string {
  return `${hourHeaderLabel(hour)}:00`;
}

/** "Sun 03-15": weekday plus month-day (the year is implied by the week and would crowd the row). */
export function dayRowLabel(day: { day: string; weekday: number }): string {
  return `${weekdayLabel(day.weekday)} ${day.day.slice(5)}`;
}

/**
 * The exact value of a cell in words, used as its accessible name, its hover title and the
 * readout line, so colour is never the only carrier of the value.
 *
 * @example describeHeatmapCell(sunday, { hour: 9, milliseconds: 5_400_000, level: 5 }) // "Sun 03-15, 09:00: 01:30:00"
 */
export function describeHeatmapCell(day: HeatmapDay, cell: HeatmapCell): string {
  const dayLabel = dayRowLabel(day);
  const hour = hourStartLabel(cell.hour);
  if (cell.milliseconds === 0) return translate('reportsHeatmapCellEmpty', [dayLabel, hour]);
  return translate('reportsHeatmapCellLabel', [
    dayLabel,
    hour,
    formatClockDuration(cell.milliseconds),
  ]);
}

/** The headline sentence for the week's busiest cell. */
export function describeHeatmapPeak(peak: HeatmapPeak, days: readonly HeatmapDay[]): string {
  const day = days.find((candidate) => candidate.day === peak.day);
  const dayLabel = day === undefined ? peak.day : dayRowLabel(day);
  return translate('reportsHeatmapPeak', [
    dayLabel,
    hourStartLabel(peak.hour),
    formatClockDuration(peak.milliseconds),
  ]);
}
