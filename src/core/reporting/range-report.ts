import { findMatchingRule } from '../monitoring-rules/matching';
import { splitSpanByLocalHour, type HourSlice } from './hour-splitting';
import { listDays, type LocalDayKey } from './local-calendar';
import {
  matchesReportFilters,
  NO_REPORT_FILTERS,
  validateReportFilters,
  type ReportFilters,
} from './report-filters';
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
  /** Category the site's rule has right now; null when uncategorized (the UI supplies the label). */
  categoryId: string | null;
  totalMilliseconds: number;
}

export interface CategoryTotal {
  /** Category id, or null for the "uncategorized" bucket (the UI supplies its label). */
  categoryId: string | null;
  name: string | null;
  color: string | null;
  totalMilliseconds: number;
}

/** Time of one category on one day; only combinations with time are listed. */
export interface CategoryDayTotal {
  day: LocalDayKey;
  /** Category id, or null for the "uncategorized" bucket. */
  categoryId: string | null;
  totalMilliseconds: number;
}

/** A site the filter can pick: any site with time in the range, whatever the active filters. */
export interface SiteOption {
  siteKey: string;
  displayName: string;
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
  /** Time per day and category (the stacked daily chart); sums to the same totals as `days`. */
  categoryDays: CategoryDayTotal[];
  /** Sites to offer in the site filter, by name; keeps the selected ones so they can be cleared. */
  siteOptions: SiteOption[];
}

export interface SiteIdentity {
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

/**
 * The site a hostname belongs to right now: its rule (or the raw hostname when no rule covers it)
 * and the category that rule currently has. Shared by every report so a rename or a category
 * change regroups the whole history the same way everywhere. A disabled rule only stops
 * recording; its history keeps the display name the user chose.
 */
export function resolveSite(
  input: Pick<ReportInput, 'rules' | 'categories'>,
  hostname: string,
): SiteIdentity {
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
  siteCategoryIds: Map<string, string | null>;
  categoryTotals: Map<string | null, number>;
  /** Day, then category id (null when uncategorized), then milliseconds. */
  categoryDayTotals: Map<string, Map<string | null, number>>;
  /** Every site seen in the range, before filters. */
  optionNames: Map<string, string>;
}

function addSliceToTotals(accumulated: Accumulated, site: SiteIdentity, slice: HourSlice): void {
  const { milliseconds } = slice;
  addMilliseconds(accumulated.dayTotals, slice.day, milliseconds);
  addMilliseconds(accumulated.siteTotals, site.siteKey, milliseconds);
  addMilliseconds(accumulated.categoryTotals, site.categoryId, milliseconds);
  accumulated.siteNames.set(site.siteKey, site.displayName);
  accumulated.siteCategoryIds.set(site.siteKey, site.categoryId);
  addCategoryDayMilliseconds(accumulated, site, slice);
}

function addCategoryDayMilliseconds(
  accumulated: Accumulated,
  site: SiteIdentity,
  slice: HourSlice,
): void {
  const forDay = accumulated.categoryDayTotals.get(slice.day) ?? new Map();
  addMilliseconds(forDay, site.categoryId, slice.milliseconds);
  accumulated.categoryDayTotals.set(slice.day, forDay);
}

function addIntervalToTotals(
  accumulated: Accumulated,
  interval: ReportedInterval,
  input: ReportInput,
): void {
  const site = resolveSite(input, interval.hostname);
  const filters = input.filters ?? NO_REPORT_FILTERS;
  // Slices outside the range (the part of an edge-crossing interval beyond it) have no day entry.
  const slices = splitSpanByLocalHour(interval, input.timeZone).filter((slice) =>
    accumulated.dayTotals.has(slice.day),
  );
  for (const slice of slices) {
    accumulated.optionNames.set(site.siteKey, site.displayName);
    if (matchesReportFilters(filters, site, slice.day)) addSliceToTotals(accumulated, site, slice);
  }
}

function accumulate(input: ReportInput): Accumulated {
  const { range } = input;
  const dayTotals = new Map(listDays(range.firstDay, range.lastDay).map((day) => [day, 0]));
  const accumulated: Accumulated = {
    dayTotals,
    siteTotals: new Map(),
    siteNames: new Map(),
    siteCategoryIds: new Map(),
    categoryTotals: new Map(),
    categoryDayTotals: new Map(),
    optionNames: new Map(),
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
  /** Narrowing beyond the range; every total in the report respects it. */
  filters?: ReportFilters;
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

// Selected sites with no time left in the range stay listed, so the filter can still be cleared.
function toSiteOptions(input: ReportInput, optionNames: Map<string, string>): SiteOption[] {
  const names = new Map(optionNames);
  for (const siteKey of input.filters?.siteKeys ?? []) {
    const rule = input.rules.find((candidate) => candidate.id === siteKey);
    if (!names.has(siteKey)) names.set(siteKey, rule?.displayName ?? siteKey);
  }
  return [...names]
    .map(([siteKey, displayName]) => ({ siteKey, displayName }))
    .sort((left, right) => left.displayName.localeCompare(right.displayName));
}

function toCategoryDayTotals({ categoryDayTotals }: Accumulated): CategoryDayTotal[] {
  return [...categoryDayTotals].flatMap(([day, forDay]) =>
    [...forDay].map(([categoryId, totalMilliseconds]) => ({ day, categoryId, totalMilliseconds })),
  );
}

function toSiteTotals({ siteTotals, siteNames, siteCategoryIds }: Accumulated): SiteTotal[] {
  return [...siteTotals]
    .map(([siteKey, totalMilliseconds]) => ({
      siteKey,
      displayName: siteNames.get(siteKey) ?? siteKey,
      categoryId: siteCategoryIds.get(siteKey) ?? null,
      totalMilliseconds,
    }))
    .sort(compareSites);
}

/**
 * Totals per day, per site, per category and per day-and-category for a range,
 * narrowed by the optional filters. Rules, display names and categories are resolved here, at
 * query time, so editing one regroups the whole history and a removed rule falls back to the raw
 * hostname. Intervals are cut at every local hour (and so at midnight) and only the part inside
 * the range counts.
 *
 * @example buildRangeReport({ intervals, rules, range, timeZone: 'America/Sao_Paulo', filters: { ...NO_REPORT_FILTERS, weekdays: [1] } })
 */
export function buildRangeReport(input: ReportInput): RangeReport {
  validateReportFilters(input.filters ?? NO_REPORT_FILTERS);
  const accumulated = accumulate(input);
  const days = [...accumulated.dayTotals].map(([day, totalMilliseconds]) => ({
    day,
    totalMilliseconds,
  }));
  return {
    range: input.range,
    totalMilliseconds: days.reduce((sum, entry) => sum + entry.totalMilliseconds, 0),
    days,
    sites: toSiteTotals(accumulated),
    categories: toCategoryTotals(accumulated.categoryTotals, input.categories ?? []),
    categoryDays: toCategoryDayTotals(accumulated),
    siteOptions: toSiteOptions(input, accumulated.optionNames),
  };
}
