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
  /** Optional: rules stored before categories existed have none. */
  categoryId?: string;
}

export interface ReportingCategory {
  id: string;
  name: string;
  color: string;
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

export interface CategoryTotal {
  /** Category id, or null for the "uncategorized" bucket (the UI supplies its label). */
  categoryId: string | null;
  name: string | null;
  color: string | null;
  totalMilliseconds: number;
}

export interface RangeReport {
  range: ReportRange;
  totalMilliseconds: number;
  /** One entry per day of the range, zero-filled so the chart shows gaps instead of skipping them. */
  days: DayTotal[];
  /** Sites with time in the range, largest first. */
  sites: SiteTotal[];
  /** Categories with time in the range, largest first; uncategorized time is its own entry. */
  categories: CategoryTotal[];
}

interface SiteIdentity {
  siteKey: string;
  displayName: string;
  categoryId: string | null;
}

// A missing rule, a rule without category and a category that was deleted all end up uncategorized.
function resolveCategoryId(
  rule: ReportingRule | undefined,
  categories: readonly ReportingCategory[],
): string | null {
  if (rule?.categoryId === undefined) return null;
  return categories.some((category) => category.id === rule.categoryId) ? rule.categoryId : null;
}

// A disabled rule only stops recording; its history keeps the display name the user chose.
function resolveSite(input: ReportInput, hostname: string): SiteIdentity {
  const { rules, categories = [] } = input;
  const rule = findMatchingRule(
    rules.map((candidate) => ({ ...candidate, enabled: true })),
    hostname,
  );
  const categoryId = resolveCategoryId(rule, categories);
  if (rule === undefined) return { siteKey: hostname, displayName: hostname, categoryId };
  return { siteKey: rule.id, displayName: rule.displayName, categoryId };
}

function addMilliseconds<Key>(totals: Map<Key, number>, key: Key, milliseconds: number): void {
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
  categoryTotals: Map<string | null, number>;
}

function addIntervalToTotals(
  accumulated: Accumulated,
  interval: ReportedInterval,
  input: ReportInput,
): void {
  const site = resolveSite(input, interval.hostname);
  // Slices outside the range (the part of an edge-crossing interval beyond it) have no day entry.
  const slices = splitSpanByLocalDay(interval, input.timeZone).filter((slice) =>
    accumulated.dayTotals.has(slice.day),
  );
  for (const slice of slices) {
    addMilliseconds(accumulated.dayTotals, slice.day, slice.milliseconds);
    addMilliseconds(accumulated.siteTotals, site.siteKey, slice.milliseconds);
    addMilliseconds(accumulated.categoryTotals, site.categoryId, slice.milliseconds);
    accumulated.siteNames.set(site.siteKey, site.displayName);
  }
}

function accumulate(input: ReportInput): Accumulated {
  const { range } = input;
  const dayTotals = new Map(listDays(range.firstDay, range.lastDay).map((day) => [day, 0]));
  const accumulated: Accumulated = {
    dayTotals,
    siteTotals: new Map(),
    siteNames: new Map(),
    categoryTotals: new Map(),
  };
  for (const interval of input.intervals) addIntervalToTotals(accumulated, interval, input);
  return accumulated;
}

export interface ReportInput {
  intervals: readonly ReportedInterval[];
  rules: readonly ReportingRule[];
  range: ReportRange;
  timeZone: string;
  /** Categories that currently exist; a rule pointing to any other id counts as uncategorized. */
  categories?: readonly ReportingCategory[];
}

function compareCategories(left: CategoryTotal, right: CategoryTotal): number {
  return (
    right.totalMilliseconds - left.totalMilliseconds ||
    (left.name ?? '').localeCompare(right.name ?? '')
  );
}

function toCategoryTotals(
  categoryTotals: Map<string | null, number>,
  categories: readonly ReportingCategory[],
): CategoryTotal[] {
  return [...categoryTotals]
    .map(([categoryId, totalMilliseconds]) => {
      const category = categories.find((candidate) => candidate.id === categoryId);
      return {
        categoryId,
        name: category?.name ?? null,
        color: category?.color ?? null,
        totalMilliseconds,
      };
    })
    .sort(compareCategories);
}

/**
 * Totals per day, per site and per category for a range. Rules, display names and categories
 * are resolved here, at query time, so editing one regroups the whole history and a removed rule falls back to the raw
 * hostname. Intervals are cut at local midnight and only the part inside the range counts.
 *
 * @example buildRangeReport({ intervals, rules, range, timeZone: 'America/Sao_Paulo' })
 */
export function buildRangeReport(input: ReportInput): RangeReport {
  const { dayTotals, siteTotals, siteNames, categoryTotals } = accumulate(input);
  const sites = [...siteTotals].map(([siteKey, totalMilliseconds]) => ({
    siteKey,
    displayName: siteNames.get(siteKey) ?? siteKey,
    totalMilliseconds,
  }));
  const days = [...dayTotals].map(([day, totalMilliseconds]) => ({ day, totalMilliseconds }));
  const totalMilliseconds = days.reduce((sum, entry) => sum + entry.totalMilliseconds, 0);
  return {
    range: input.range,
    totalMilliseconds,
    days,
    sites: sites.sort(compareSites),
    categories: toCategoryTotals(categoryTotals, input.categories ?? []),
  };
}
