export interface CategorizedRule {
  categoryId?: string;
}

/**
 * How many monitoring rules (sites) each category holds; uncategorized rules are not counted.
 * A category with no rule has no entry, so read it with `?? 0`.
 *
 * @example countSitesPerCategory(rules).get(category.id) ?? 0
 */
export function countSitesPerCategory(rules: readonly CategorizedRule[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { categoryId } of rules) {
    if (categoryId === undefined) continue;
    counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
  }
  return counts;
}
