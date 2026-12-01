import { weekdayOf, type LocalDayKey } from './local-calendar';

/**
 * Narrowing criteria besides the date range (which is the report's own range). An empty list
 * means "no restriction"; criteria combine with AND, values inside a list with OR.
 */
export interface ReportFilters {
  /** Site keys as reported in `SiteTotal.siteKey`. */
  siteKeys: readonly string[];
  /** Category ids; null selects the uncategorized bucket. */
  categoryIds: readonly (string | null)[];
  /** Days of the week, 0 for Sunday to 6 for Saturday. */
  weekdays: readonly number[];
}

export const NO_REPORT_FILTERS: ReportFilters = { siteKeys: [], categoryIds: [], weekdays: [] };

export interface FilterableSite {
  siteKey: string;
  categoryId: string | null;
}

/** Rejects a weekday outside 0 to 6, naming the value (filters come from UI state or storage). */
export function validateReportFilters(filters: ReportFilters): ReportFilters {
  for (const weekday of filters.weekdays) {
    if (Number.isInteger(weekday) && weekday >= 0 && weekday <= 6) continue;
    throw new Error(
      `Invalid weekday filter: got ${String(weekday)}, expected an integer from 0 (Sunday) to 6 (Saturday)`,
    );
  }
  return filters;
}

export function hasActiveFilters(filters: ReportFilters): boolean {
  return filters.siteKeys.length + filters.categoryIds.length + filters.weekdays.length > 0;
}

/**
 * True when a slice of time on `day` for `site` passes every filter.
 *
 * @example matchesReportFilters({ ...NO_REPORT_FILTERS, weekdays: [1] }, site, '2026-03-16') // a Monday: true
 */
export function matchesReportFilters(
  filters: ReportFilters,
  site: FilterableSite,
  day: LocalDayKey,
): boolean {
  const { siteKeys, categoryIds, weekdays } = filters;
  return (
    (siteKeys.length === 0 || siteKeys.includes(site.siteKey)) &&
    (categoryIds.length === 0 || categoryIds.includes(site.categoryId)) &&
    (weekdays.length === 0 || weekdays.includes(weekdayOf(day)))
  );
}

/** Restricts to one site, or to all sites when `siteKey` is null. */
export function withSiteKey(filters: ReportFilters, siteKey: string | null): ReportFilters {
  return { ...filters, siteKeys: siteKey === null ? [] : [siteKey] };
}

/** `undefined` clears the category filter; null selects uncategorized. */
export function withCategoryId(
  filters: ReportFilters,
  categoryId: string | null | undefined,
): ReportFilters {
  return { ...filters, categoryIds: categoryId === undefined ? [] : [categoryId] };
}

export function toggleWeekday(filters: ReportFilters, weekday: number): ReportFilters {
  const weekdays = filters.weekdays.includes(weekday)
    ? filters.weekdays.filter((selected) => selected !== weekday)
    : [...filters.weekdays, weekday].sort();
  return validateReportFilters({ ...filters, weekdays });
}
