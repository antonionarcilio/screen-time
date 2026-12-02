import type { CategoryTotal, SiteTotal } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import type { TotalsRow } from './TotalsBarChart';

const SITE_BAR_COLOR = 'var(--chart-1)';
const NEUTRAL_BAR_COLOR = 'var(--muted-foreground)';
// Not a valid category id (ids are UUIDs), so it can never collide with a real category's row key.
const UNCATEGORIZED_ROW_KEY = 'uncategorized';

/** One bar per site, largest first (the order the report already has). */
export function toSiteRows(sites: readonly SiteTotal[]): TotalsRow[] {
  return sites.map((site) => ({
    key: site.siteKey,
    label: site.displayName,
    color: SITE_BAR_COLOR,
    totalMilliseconds: site.totalMilliseconds,
  }));
}

/** One bar per category in its own color; sites with no category are their own "Uncategorized" bar. */
export function toCategoryRows(categories: readonly CategoryTotal[]): TotalsRow[] {
  return categories.map((category) => ({
    key: category.categoryId ?? UNCATEGORIZED_ROW_KEY,
    label: category.name ?? translate('categoryUncategorized'),
    color: category.color ?? NEUTRAL_BAR_COLOR,
    totalMilliseconds: category.totalMilliseconds,
  }));
}
