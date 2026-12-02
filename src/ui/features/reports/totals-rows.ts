import type { SiteTotal } from '@/core/reporting/range-report';
import type { TotalsRow } from './TotalsBarChart';

const SITE_BAR_COLOR = 'var(--chart-1)';

/** One bar per site, largest first (the order the report already has). */
export function toSiteRows(sites: readonly SiteTotal[]): TotalsRow[] {
  return sites.map((site) => ({
    key: site.siteKey,
    label: site.displayName,
    color: SITE_BAR_COLOR,
    totalMilliseconds: site.totalMilliseconds,
  }));
}
