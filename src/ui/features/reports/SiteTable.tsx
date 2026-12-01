import type { SiteTotal } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import { TotalsTable } from './TotalsTable';

/** Time per site, largest first, with its share of the range total; sortable and searchable by name. */
export function SiteTable(props: { sites: SiteTotal[]; totalMilliseconds: number }) {
  const rows = props.sites.map((site) => ({
    key: site.siteKey,
    label: site.displayName,
    totalMilliseconds: site.totalMilliseconds,
  }));
  return (
    <TotalsTable
      rows={rows}
      totalMilliseconds={props.totalMilliseconds}
      titleId="reports-table-title"
      labelHeader={translate('reportsColumnSite')}
      filterLabel={translate('reportsSiteSearch')}
    />
  );
}
