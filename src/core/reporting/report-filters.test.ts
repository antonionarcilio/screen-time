import {
  hasActiveFilters,
  matchesReportFilters,
  NO_REPORT_FILTERS,
  toggleWeekday,
  validateReportFilters,
  withCategoryId,
  withSiteKey,
} from './report-filters';

const site = { siteKey: 'rule-facebook', categoryId: 'social' };
// 2026-03-16 is a Monday.
const MONDAY = '2026-03-16';

describe('report filters', () => {
  it('lets everything through when no filter is set', () => {
    expect(matchesReportFilters(NO_REPORT_FILTERS, site, MONDAY)).toBe(true);
    expect(hasActiveFilters(NO_REPORT_FILTERS)).toBe(false);
  });

  it('requires every filter to match', () => {
    const filters = { siteKeys: ['rule-facebook'], categoryIds: ['social'], weekdays: [1] };
    expect(matchesReportFilters(filters, site, MONDAY)).toBe(true);
    expect(matchesReportFilters({ ...filters, weekdays: [2] }, site, MONDAY)).toBe(false);
    expect(matchesReportFilters({ ...filters, siteKeys: ['other'] }, site, MONDAY)).toBe(false);
    expect(matchesReportFilters({ ...filters, categoryIds: [null] }, site, MONDAY)).toBe(false);
  });

  it('matches the uncategorized bucket with null', () => {
    const filters = withCategoryId(NO_REPORT_FILTERS, null);
    expect(matchesReportFilters(filters, { siteKey: 'a', categoryId: null }, MONDAY)).toBe(true);
    expect(matchesReportFilters(filters, site, MONDAY)).toBe(false);
  });

  it('sets, replaces and clears single choices', () => {
    const picked = withSiteKey(NO_REPORT_FILTERS, 'a');
    expect(withSiteKey(picked, 'b').siteKeys).toEqual(['b']);
    expect(withSiteKey(picked, null).siteKeys).toEqual([]);
    expect(withCategoryId(withCategoryId(picked, 'x'), undefined).categoryIds).toEqual([]);
  });

  it('toggles weekdays on and off, keeping them sorted', () => {
    const filters = toggleWeekday(toggleWeekday(NO_REPORT_FILTERS, 5), 1);
    expect(filters.weekdays).toEqual([1, 5]);
    expect(toggleWeekday(filters, 1).weekdays).toEqual([5]);
  });

  it('rejects a weekday outside 0 to 6 naming the value', () => {
    expect(() => validateReportFilters({ ...NO_REPORT_FILTERS, weekdays: [7] })).toThrow(
      'got 7, expected an integer from 0 (Sunday) to 6 (Saturday)',
    );
  });
});
