import type { CategorizedRule } from './category-site-count';

export interface SiteFilter {
  /** Text searched in the hostname and the display name; blank matches everything. */
  query: string;
  /** 'all', 'uncategorized' or the id of one category. */
  category: string;
}

export const ALL_CATEGORIES = 'all';
export const UNCATEGORIZED = 'uncategorized';

interface FilterableRule extends CategorizedRule {
  hostnamePattern: string;
  displayName: string;
}

function matchesQuery(rule: FilterableRule, normalizedQuery: string): boolean {
  if (normalizedQuery === '') return true;
  return [rule.hostnamePattern, rule.displayName].some((text) =>
    text.toLowerCase().includes(normalizedQuery),
  );
}

// A reference to a deleted category reads as uncategorized, as everywhere else in the product.
function matchesCategory(
  rule: FilterableRule,
  knownCategoryIds: readonly string[],
  category: string,
): boolean {
  if (category === ALL_CATEGORIES) return true;
  const isCategorized = rule.categoryId !== undefined && knownCategoryIds.includes(rule.categoryId);
  return category === UNCATEGORIZED ? !isCategorized : rule.categoryId === category;
}

/**
 * The rules that pass the search box and the category filter of the Monitored sites tab.
 *
 * @example filterMonitoredSites(rules, ['work'], { query: 'git', category: 'work' })
 */
export function filterMonitoredSites<Rule extends FilterableRule>(
  rules: readonly Rule[],
  knownCategoryIds: readonly string[],
  filter: SiteFilter,
): Rule[] {
  const normalizedQuery = filter.query.trim().toLowerCase();
  return rules.filter(
    (rule) =>
      matchesQuery(rule, normalizedQuery) &&
      matchesCategory(rule, knownCategoryIds, filter.category),
  );
}
