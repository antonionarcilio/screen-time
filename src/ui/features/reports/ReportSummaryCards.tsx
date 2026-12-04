import { ArrowUpRightIcon, MinusIcon, TimerIcon } from 'lucide-react';
import { compareWithYesterday } from '@/core/reporting/day-comparison';
import type { RangeReport } from '@/core/reporting/range-report';
import type { ReportRange } from '@/core/reporting/report-range';
import { periodKindOf } from '@/core/ai-prompt/prompt-periods';
import { countNewSites } from '@/core/reporting/site-insights';
import { summarizeReport } from '@/core/reporting/report-summary';
import { translate } from '@/platform/translate';
import { translateReportDuration } from '@/ui/lib/translate-duration';
import { DeltaBadge } from './DeltaBadge';
import { describeComparison, type BadgeContent } from './summary-badges';
import type { ReportInsights } from './use-report-insights';

interface SummaryCardProps {
  label: string;
  value: string;
  badge: BadgeContent;
}

function SummaryCard({ label, value, badge }: SummaryCardProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="bg-card flex flex-col gap-2.5 rounded-[10px] border p-5"
    >
      <span className="text-muted-foreground text-[13px]">{label}</span>
      <span className="text-[26px] leading-[33px] font-semibold tabular-nums">{value}</span>
      <DeltaBadge {...badge} />
    </div>
  );
}

function categoryNameOf(report: RangeReport): string {
  const [top] = report.categories;
  if (top === undefined) return '—';
  return top.name ?? translate('categoryUncategorized');
}

function topCategoryBadge(report: RangeReport): BadgeContent {
  const [top] = report.categories;
  const percent = top ? Math.round((top.totalMilliseconds / report.totalMilliseconds) * 100) : 0;
  return {
    icon: MinusIcon,
    tone: 'neutral',
    text: translate('reportsDeltaTopCategoryShare', [String(percent)]),
  };
}

function averageBadge(report: RangeReport, insights: ReportInsights, range: ReportRange) {
  const previous = insights.comparison.previousReport;
  const against =
    periodKindOf(range) === 'week' ? 'reportsDeltaVsPreviousWeek' : 'reportsDeltaVsPreviousPeriod';
  return describeComparison(
    compareWithYesterday(report.totalMilliseconds, previous.totalMilliseconds),
    against,
  );
}

function newSitesBadge(report: RangeReport, insights: ReportInsights): BadgeContent {
  const { previousReport } = insights.comparison;
  if (previousReport.totalMilliseconds === 0) {
    return { icon: MinusIcon, tone: 'neutral', text: translate('reportsDeltaUnavailable') };
  }
  const count = countNewSites(report, previousReport);
  if (count === 0)
    return { icon: MinusIcon, tone: 'neutral', text: translate('reportsDeltaNoNewSites') };
  const key = count === 1 ? 'reportsDeltaNewSitesOne' : 'reportsDeltaNewSitesMany';
  return { icon: ArrowUpRightIcon, tone: 'success', text: translate(key, [String(count)]) };
}

function extraMinutesBadge(insights: ReportInsights): BadgeContent {
  const reached = insights.adherence?.reachedLimitDays ?? 0;
  const key =
    reached === 0
      ? 'reportsDeltaLimitsReachedNone'
      : reached === 1
        ? 'reportsDeltaLimitsReachedOne'
        : 'reportsDeltaLimitsReachedMany';
  return { icon: TimerIcon, tone: 'neutral', text: translate(key, [String(reached)]) };
}

function todayBadge(insights: ReportInsights): BadgeContent {
  if (insights.today === null) {
    return { icon: MinusIcon, tone: 'neutral', text: translate('reportsDeltaUnavailable') };
  }
  return describeComparison(insights.today.comparison, 'reportsDeltaVsYesterday');
}

interface ReportSummaryCardsProps {
  report: RangeReport;
  range: ReportRange;
  insights: ReportInsights;
}

function timeCards(props: ReportSummaryCardsProps): SummaryCardProps[] {
  const { report, range, insights } = props;
  return [
    {
      label: translate('reportsSummaryToday'),
      value: translateReportDuration(insights.today?.todayMilliseconds ?? 0),
      badge: todayBadge(insights),
    },
    {
      label: translate('reportsSummaryAverage'),
      value: translateReportDuration(summarizeReport(report).averageMillisecondsPerDay),
      badge: averageBadge(report, insights, range),
    },
  ];
}

function groupingCards({ report, insights }: ReportSummaryCardsProps): SummaryCardProps[] {
  const extraMinutes = String(insights.adherence?.extraMinutes ?? 0);
  return [
    {
      label: translate('reportsSummarySites'),
      value: String(summarizeReport(report).siteCount),
      badge: newSitesBadge(report, insights),
    },
    {
      label: translate('reportsSummaryTopCategory'),
      value: categoryNameOf(report),
      badge: topCategoryBadge(report),
    },
    {
      label: translate('reportsSummaryExtraMinutes'),
      value: translate('reportsExtraMinutesValue', [extraMinutes]),
      badge: extraMinutesBadge(insights),
    },
  ];
}

/**
 * The headline figures above the charts: today against yesterday, the daily average against the
 * previous period, sites with time (and how many are new), the largest category and the extra
 * minutes taken. They come from the same filtered reports as the charts, so they never disagree.
 *
 * @example <ReportSummaryCards report={report} range={range} insights={insights} />
 */
export function ReportSummaryCards(props: ReportSummaryCardsProps) {
  const cards = [...timeCards(props), ...groupingCards(props)];
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
      {cards.map((card) => (
        <SummaryCard key={card.label} {...card} />
      ))}
    </div>
  );
}
