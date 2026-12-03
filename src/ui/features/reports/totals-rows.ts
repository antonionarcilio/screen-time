import type { SiteTotal } from '@/core/reporting/range-report';
import { siteColorAt } from './share-slices';
import type { TotalsRow } from './TotalsBarChart';

/** One bar per site, largest first (the order the report already has). */
export function toSiteRows(sites: readonly SiteTotal[]): TotalsRow[] {
  return sites.map((site, index) => ({
    key: site.siteKey,
    label: site.displayName,
    color: siteColorAt(index),
    totalMilliseconds: site.totalMilliseconds,
  }));
}
