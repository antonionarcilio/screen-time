import type { SiteTotal } from '@/core/reporting/range-report';
import { siteColorAt } from './share-slices';
import type { TotalsRow } from './TotalsBarChart';

/** One bar per site, largest first (the order the report already has), with its category under the name. */
export function toSiteRows(
  sites: readonly SiteTotal[],
  categoryNameOf: (categoryId: string | null) => string,
): TotalsRow[] {
  return sites.map((site, index) => ({
    key: site.siteKey,
    label: site.displayName,
    caption: categoryNameOf(site.categoryId),
    color: siteColorAt(index),
    totalMilliseconds: site.totalMilliseconds,
  }));
}
