import { closeOpenIntervalAt } from './open-interval-span';
import { splitSpanByLocalHour } from './hour-splitting';
import type { LocalDayKey } from './local-calendar';
import { listWeekDays } from './local-week';
import {
  resolveSite,
  type ReportedInterval,
  type ReportingCategory,
  type ReportingRule,
} from './range-report';
import {
  matchesReportFilters,
  NO_REPORT_FILTERS,
  validateReportFilters,
  type ReportFilters,
} from './report-filters';

export const HOURS_PER_DAY = 24;
/** Shading steps of a non-empty cell; level 0 is the separate "no time" state. */
export const INTENSITY_LEVELS = 5;

export type IntensityLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface HeatmapCell {
  /** Local clock hour, 0 to 23. */
  hour: number;
  milliseconds: number;
  level: IntensityLevel;
}

export interface HeatmapDay {
  day: LocalDayKey;
  /** 0 for Sunday to 6 for Saturday (the row's position in the week). */
  weekday: number;
  /** Always 24 cells, hour 0 first. */
  cells: HeatmapCell[];
}

export interface HeatmapPeak {
  day: LocalDayKey;
  hour: number;
  milliseconds: number;
}

export interface WeeklyHeatmap {
  weekStart: LocalDayKey;
  /** Always 7 days, Sunday first. */
  days: HeatmapDay[];
  /** The busiest cell's time; the scale of the shading. 0 for an empty week. */
  maxMilliseconds: number;
  totalMilliseconds: number;
  /** Largest cell, the earliest one on a tie; null for an empty week. */
  peak: HeatmapPeak | null;
}

export interface WeeklyHeatmapInput {
  /** Stored intervals; those outside the week are ignored. */
  intervals: readonly ReportedInterval[];
  openInterval?: { hostname: string; startedAt: number } | null;
  /** Instant up to which the open interval counts. */
  nowMilliseconds: number;
  rules: readonly ReportingRule[];
  categories?: readonly ReportingCategory[];
  /** Only the site and category parts apply; the day-of-week part is ignored on purpose. */
  filters?: ReportFilters;
  /** The Sunday that starts the displayed week. */
  weekStart: LocalDayKey;
  timeZone: string;
}

/**
 * Share of the week's busiest cell rounded up into five steps, so any time at all is at least
 * level 1 and the busiest cell is level 5. 0 means no time.
 *
 * @example intensityLevelOf(30 * 60_000, 60 * 60_000) // 3
 */
export function intensityLevelOf(milliseconds: number, maxMilliseconds: number): IntensityLevel {
  if (milliseconds <= 0 || maxMilliseconds <= 0) return 0;
  return Math.min(
    INTENSITY_LEVELS,
    Math.ceil((milliseconds / maxMilliseconds) * INTENSITY_LEVELS),
  ) as IntensityLevel;
}

// Cells are keyed by the LOCAL CLOCK hour of a local date, so every day has exactly 24 cells even
// when daylight saving makes it 23 or 25 hours long: on a spring-forward day the skipped hour just
// stays empty, and on a fall-back day the repeated hour is summed into its single cell (it can
// hold up to two hours). The grid stays rectangular and each cell matches what the clock showed.
function emptyMatrix(days: readonly LocalDayKey[]): Map<LocalDayKey, number[]> {
  return new Map(days.map((day) => [day, Array.from({ length: HOURS_PER_DAY }, () => 0)]));
}

function addIntervalToMatrix(
  matrix: Map<LocalDayKey, number[]>,
  interval: ReportedInterval,
  input: WeeklyHeatmapInput,
): void {
  const site = resolveSite(input, interval.hostname);
  // The weekday filter is dropped here, in one place, so no caller can re-enable it by accident.
  const filters = { ...(input.filters ?? NO_REPORT_FILTERS), weekdays: [] };
  for (const slice of splitSpanByLocalHour(interval, input.timeZone)) {
    const hours = matrix.get(slice.day);
    if (hours === undefined || !matchesReportFilters(filters, site, slice.day)) continue;
    hours[slice.hour] = (hours[slice.hour] ?? 0) + slice.milliseconds;
  }
}

function collectIntervals(input: WeeklyHeatmapInput): ReportedInterval[] {
  const inProgress = closeOpenIntervalAt(input.openInterval ?? null, input.nowMilliseconds);
  return inProgress === null ? [...input.intervals] : [...input.intervals, inProgress];
}

function findPeak(days: readonly HeatmapDay[]): HeatmapPeak | null {
  const cells = days.flatMap(({ day, cells }) => cells.map((cell) => ({ day, ...cell })));
  // Strictly greater: scanning in chronological order, the earliest cell keeps a tie.
  const peak = cells.reduce<(typeof cells)[number] | null>(
    (best, cell) => (cell.milliseconds > (best?.milliseconds ?? 0) ? cell : best),
    null,
  );
  return peak && { day: peak.day, hour: peak.hour, milliseconds: peak.milliseconds };
}

function toHeatmapDays(matrix: Map<LocalDayKey, number[]>, max: number): HeatmapDay[] {
  return [...matrix].map(([day, hours], weekday) => ({
    day,
    weekday,
    cells: hours.map((milliseconds, hour) => ({
      hour,
      milliseconds,
      level: intensityLevelOf(milliseconds, max),
    })),
  }));
}

/**
 * Time per local hour for each day of a Sunday-to-Saturday week, with the shading level of every
 * cell and the week's peak. Rules, display names and categories are resolved here at query time,
 * intervals are cut at every local hour (and so at midnight), and the interval in progress counts
 * up to `nowMilliseconds`. Pure: no clock, no storage.
 *
 * @example buildWeeklyHeatmap({ intervals, rules, weekStart: '2026-03-15', timeZone: 'America/Sao_Paulo', nowMilliseconds })
 */
export function buildWeeklyHeatmap(input: WeeklyHeatmapInput): WeeklyHeatmap {
  validateReportFilters(input.filters ?? NO_REPORT_FILTERS);
  const matrix = emptyMatrix(listWeekDays(input.weekStart));
  for (const interval of collectIntervals(input)) addIntervalToMatrix(matrix, interval, input);
  const max = Math.max(0, ...[...matrix.values()].flat());
  const days = toHeatmapDays(matrix, max);
  const totalMilliseconds = [...matrix.values()].flat().reduce((sum, value) => sum + value, 0);
  return {
    weekStart: input.weekStart,
    days,
    maxMilliseconds: max,
    totalMilliseconds,
    peak: findPeak(days),
  };
}
