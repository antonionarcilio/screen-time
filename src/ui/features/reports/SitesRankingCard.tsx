import { useState } from 'react';
import type { RangeReport, ReportingCategory } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import { translateReportDuration } from '@/ui/lib/translate-duration';
import { describeWindow } from './report-window-text';
import { ReportCard } from './ReportCard';
import { ReportCardHeader } from './ReportCardHeader';
import { TotalsBarChart, type TotalsRow } from './TotalsBarChart';
import { toSiteRows } from './totals-rows';
import type { ToggleSelection } from './use-toggle-selection';

/** The ranking lists this many sites; the rest fold into the footer until "See all sites". */
export const VISIBLE_SITE_COUNT = 8;

interface SitesRankingCardProps {
  report: RangeReport;
  categories: readonly ReportingCategory[];
  selection: ToggleSelection;
  endsToday: boolean;
}

function SiteCountAside({ count }: { count: number }) {
  const text =
    count === 1
      ? translate('reportsSiteCountOne')
      : translate('reportsSiteCountMany', [String(count)]);
  return <p className="text-muted-foreground text-[11px]">{text}</p>;
}

interface FooterProps {
  rest: TotalsRow[];
  expanded: boolean;
  onToggle: () => void;
}

function RestSummary({ rest }: { rest: TotalsRow[] }) {
  const restMilliseconds = rest.reduce((sum, row) => sum + row.totalMilliseconds, 0);
  const restKey = rest.length === 1 ? 'reportsSitesRestOne' : 'reportsSitesRestMany';
  return (
    <span className="text-muted-foreground">
      {translate(restKey, [String(rest.length), translateReportDuration(restMilliseconds)])}
    </span>
  );
}

function RankingFooter({ rest, expanded, onToggle }: FooterProps) {
  if (rest.length === 0) return null;
  return (
    <div className="flex items-center justify-between pt-2.5 text-xs">
      {expanded ? <span /> : <RestSummary rest={rest} />}
      <button
        type="button"
        aria-expanded={expanded}
        className="text-category-deep font-semibold"
        onClick={onToggle}
      >
        {translate(expanded ? 'reportsSeeFewerSites' : 'reportsSeeAllSites')}
      </button>
    </div>
  );
}

function useSiteRows({ report, categories }: SitesRankingCardProps): TotalsRow[] {
  const categoryNameOf = (categoryId: string | null) =>
    categories.find((category) => category.id === categoryId)?.name ??
    translate('categoryUncategorized');
  return toSiteRows(report.sites, categoryNameOf);
}

function RankingHeader({ props, count }: { props: SitesRankingCardProps; count: number }) {
  const window = describeWindow(props.report.days.length, props.endsToday);
  return (
    <ReportCardHeader
      id="reports-time-title"
      title={translate('reportsTableTitle')}
      subtitle={translate('reportsSiteRankingSubtitle', [window])}
      aside={<SiteCountAside count={count} />}
    />
  );
}

function RankingChart(props: {
  cardProps: SitesRankingCardProps;
  rows: TotalsRow[];
  visible: number;
}) {
  const { report, selection } = props.cardProps;
  return (
    <TotalsBarChart
      rows={props.rows}
      visibleRowCount={props.visible}
      totalMilliseconds={report.totalMilliseconds}
      accessibleName={translate('reportsTableTitle')}
      labelHeader={translate('reportsColumnSite')}
      selectedKey={selection.selectedKey}
      onToggle={selection.toggle}
    />
  );
}

function RankingBody({ props, rows }: { props: SitesRankingCardProps; rows: TotalsRow[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? rows.length : VISIBLE_SITE_COUNT;
  return (
    <>
      <RankingChart cardProps={props} rows={rows} visible={visible} />
      <RankingFooter
        rest={rows.slice(VISIBLE_SITE_COUNT)}
        expanded={expanded}
        onToggle={() => setExpanded(!expanded)}
      />
    </>
  );
}

/**
 * "Time per site": the ranking with each site's category under its name, linked with the share
 * card. Past eight sites the rest are summed in a footer, and "See all sites" opens the full list.
 */
export function SitesRankingCard(props: SitesRankingCardProps) {
  const rows = useSiteRows(props);
  return (
    <ReportCard labelledBy="reports-time-title" className="gap-1.5 lg:col-span-2">
      <RankingHeader props={props} count={rows.length} />
      <RankingBody props={props} rows={rows} />
    </ReportCard>
  );
}
