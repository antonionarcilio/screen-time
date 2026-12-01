import { findMatchingRule } from '../monitoring-rules/matching';
import { splitSpanByLocalDay } from './day-splitting';
import { listDays, type LocalDayKey } from './local-calendar';
import type { ReportRange } from './report-range';

export interface ReportedInterval {
  hostname: string;
  startedAt: number;
  endedAt: number;
}

export interface ReportingRule {
  id: string;
  hostnamePattern: string;
  displayName: string;
}

export interface DayTotal {
  day: LocalDayKey;
  totalMilliseconds: number;
}

export interface SiteTotal {
  /** Rule id when a rule covers the hostname, the raw hostname otherwise; stable across renames. */
  siteKey: string;
  displayName: string;
  totalMilliseconds: number;
}

export interface RangeReport {
  range: ReportRange;
  totalMilliseconds: number;
  /** One entry per day of the range, zero-filled so the chart shows gaps instead of skipping them. */
  days: DayTotal[];
  /** Sites with time in the range, largest first. */
  sites: SiteTotal[];
}

interface SiteIdentity {
  siteKey: string;
  displayName: string;
}

// A disabled rule only stops recording; its history keeps the display name the user chose.
function resolveSite(rules: readonly ReportingRule[], hostname: string): SiteIdentity {
  const rule = findMatchingRule(
    rules.map((candidate) => ({ ...candidate, enabled: true })),
    hostname,
  );
  if (rule === undefined) return { siteKey: hostname, displayName: hostname };
  return { siteKey: rule.id, displayName: rule.displayName };
}

function addMilliseconds(totals: Map<string, number>, key: string, milliseconds: number): void {
  totals.set(key, (totals.get(key) ?? 0) + milliseconds);
}

function compareSites(left: SiteTotal, right: SiteTotal): number {
  return (
    right.totalMilliseconds - left.totalMilliseconds ||
    left.displayName.localeCompare(right.displayName)
  );
}

interface Accumulated {
  dayTotals: Map<string, number>;
  siteTotals: Map<string, number>;
  siteNames: Map<string, string>;
}

function addIntervalToTotals(
  accumulated: Accumulated,
  interval: ReportedInterval,
  input: ReportInput,
): void {
  const site = resolveSite(input.rules, interval.hostname);
  // Slices outside the range (the part of an edge-crossing interval beyond it) have no day entry.
  const slices = splitSpanByLocalDay(interval, input.timeZone).filter((slice) =>
    accumulated.dayTotals.has(slice.day),
  );
  for (const slice of slices) {
    addMilliseconds(accumulated.dayTotals, slice.day, slice.milliseconds);
    addMilliseconds(accumulated.siteTotals, site.siteKey, slice.milliseconds);
    accumulated.siteNames.set(site.siteKey, site.displayName);
  }
}

function accumulate(input: ReportInput): Accumulated {
  const { range } = input;
  const dayTotals = new Map(listDays(range.firstDay, range.lastDay).map((day) => [day, 0]));
  const accumulated: Accumulated = { dayTotals, siteTotals: new Map(), siteNames: new Map() };
  for (const interval of input.intervals) addIntervalToTotals(accumulated, interval, input);
  return accumulated;
}

export interface ReportInput {
  intervals: readonly ReportedInterval[];
  rules: readonly ReportingRule[];
  range: ReportRange;
  timeZone: string;
}

/**
 * Totals per day and per site for a range. Rules and display names are resolved here, at query
 * time, so editing one regroups the whole history and a removed rule falls back to the raw
 * hostname. Intervals are cut at local midnight and only the part inside the range counts.
 *
 * @example buildRangeReport({ intervals, rules, range, timeZone: 'America/Sao_Paulo' })
 */
export function buildRangeReport(input: ReportInput): RangeReport {
  const { dayTotals, siteTotals, siteNames } = accumulate(input);
  const sites = [...siteTotals].map(([siteKey, totalMilliseconds]) => ({
    siteKey,
    displayName: siteNames.get(siteKey) ?? siteKey,
    totalMilliseconds,
  }));
  const days = [...dayTotals].map(([day, totalMilliseconds]) => ({ day, totalMilliseconds }));
  const totalMilliseconds = days.reduce((sum, entry) => sum + entry.totalMilliseconds, 0);
  return { range: input.range, totalMilliseconds, days, sites: sites.sort(compareSites) };
}
