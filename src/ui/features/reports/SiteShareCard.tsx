import type { RangeReport } from '@/core/reporting/range-report';
import { summarizeInsights } from '@/core/reporting/site-insights';
import { translate } from '@/platform/translate';
import { translateReportDuration } from '@/ui/lib/translate-duration';
import { InsightNote } from './InsightNote';
import { ReportCard } from './ReportCard';
import { ReportCardHeader } from './ReportCardHeader';
import { ShareBar, ShareLegend } from './ShareChart';
import { toSiteSlices } from './share-slices';
import { toSelectionProps, type ToggleSelection } from './use-toggle-selection';

interface SiteShareCardProps {
  report: RangeReport;
  selection: ToggleSelection;
}

function PeriodFigure({ totalMilliseconds }: { totalMilliseconds: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[22px] leading-7 font-semibold tabular-nums">
        {translateReportDuration(totalMilliseconds)}
      </span>
      <span className="text-muted-foreground text-[11px]">
        {translate('reportsShareTotalCaption')}
      </span>
    </div>
  );
}

function TopSitesNote({ report }: { report: SiteShareCardProps['report'] }) {
  const { topSitesShare } = summarizeInsights(report);
  if (topSitesShare === null) return null;
  return (
    <InsightNote
      text={translate('reportsTopSitesInsight', [
        String(topSitesShare.siteCount),
        String(topSitesShare.percent),
      ])}
    />
  );
}

function ShareHeader() {
  return (
    <ReportCardHeader
      id="reports-site-share-title"
      title={translate('reportsShareTitle')}
      aside={
        <p className="text-muted-foreground text-[11px]">{translate('reportsSharePerSite')}</p>
      }
    />
  );
}

/**
 * "Share": the period total, one bar split by site (the five largest and the rest), a legend with
 * each share and, with more than three sites, how much the three largest hold together.
 */
export function SiteShareCard({ report, selection }: SiteShareCardProps) {
  const slices = toSiteSlices(report.sites);
  const shared = {
    ...toSelectionProps(selection),
    slices,
    totalMilliseconds: report.totalMilliseconds,
    clearLabel: translate('reportsClearSelection'),
  };
  return (
    <ReportCard labelledBy="reports-site-share-title" className="lg:col-span-1">
      <ShareHeader />
      <div className="flex flex-col gap-3">
        <PeriodFigure totalMilliseconds={report.totalMilliseconds} />
        <ShareBar {...shared} accessibleName={translate('reportsShareTitle')} />
      </div>
      <ShareLegend {...shared} />
      <TopSitesNote report={report} />
    </ReportCard>
  );
}
