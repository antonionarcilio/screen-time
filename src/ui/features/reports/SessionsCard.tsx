import type { SessionGroup, SessionSummary } from '@/core/reporting/session-summary';
import { translate } from '@/platform/translate';
import { translateDurationWithSeconds, translateReportDuration } from '@/ui/lib/translate-duration';
import { InsightNote } from './InsightNote';
import { ReportCard } from './ReportCard';
import { ReportCardHeader } from './ReportCardHeader';

interface GroupStyle {
  key: 'short' | 'medium' | 'long';
  color: string;
  /** Text color on the segment: the lightest color needs dark text, the others light text. */
  textClass: string;
  groupMessage: string;
}

const GROUPS: GroupStyle[] = [
  {
    key: 'short',
    color: 'var(--chart-ordinal-1)',
    textClass: 'text-foreground',
    groupMessage: 'reportsSessionsShort',
  },
  {
    key: 'medium',
    color: 'var(--chart-ordinal-2)',
    textClass: 'text-foreground-inverse',
    groupMessage: 'reportsSessionsMedium',
  },
  {
    key: 'long',
    color: 'var(--chart-ordinal-3)',
    textClass: 'text-foreground-inverse',
    groupMessage: 'reportsSessionsLong',
  },
];

const percentOf = (part: number, whole: number) => Math.round((part / whole) * 100);

interface StackedRowProps {
  name: string;
  total: string;
  shares: { style: GroupStyle; value: number }[];
  whole: number;
}

function ShareSegment({
  style,
  value,
  whole,
}: {
  style: GroupStyle;
  value: number;
  whole: number;
}) {
  return (
    <div
      className={`flex items-center justify-center text-[11px] font-semibold ${style.textClass}`}
      style={{ flexGrow: value, backgroundColor: style.color }}
    >
      {percentOf(value, whole)}%
    </div>
  );
}

function StackedRow({ name, total, shares, whole }: StackedRowProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex w-[92px] shrink-0 flex-col gap-px">
        <span className="text-muted-foreground text-[11px]">{name}</span>
        <span className="text-sm font-semibold tabular-nums">{total}</span>
      </div>
      <div className="flex h-[38px] flex-1 gap-0.5 overflow-hidden rounded-md">
        {shares
          .filter((share) => share.value > 0)
          .map(({ style, value }) => (
            <ShareSegment key={style.key} style={style} value={value} whole={whole} />
          ))}
      </div>
    </div>
  );
}

function LegendDot({ color }: { color: string }) {
  return (
    <span className="flex h-3.5 items-center">
      <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}

function LegendEntry({ style, group }: { style: GroupStyle; group: SessionGroup }) {
  const average = translateDurationWithSeconds(group.averageMilliseconds);
  return (
    <li className="flex gap-2">
      <LegendDot color={style.color} />
      <span className="flex flex-col gap-px text-[11px]">
        <span className="font-medium">{translate(style.groupMessage)}</span>
        <span className="text-muted-foreground">
          {translate('reportsSessionsAverage', [average])}
        </span>
      </span>
    </li>
  );
}

function SessionsInsight({ summary }: { summary: SessionSummary }) {
  if (summary.long.count === 0) return null;
  return (
    <InsightNote
      text={translate('reportsSessionsInsight', [
        String(percentOf(summary.long.count, summary.sessionCount)),
        String(percentOf(summary.long.totalMilliseconds, summary.totalMilliseconds)),
      ])}
    />
  );
}

function sharesOf(summary: SessionSummary, field: 'count' | 'totalMilliseconds') {
  return GROUPS.map((style) => ({ style, value: summary[style.key][field] }));
}

function StackedRows({ summary }: { summary: SessionSummary }) {
  const countShares = sharesOf(summary, 'count');
  const timeShares = sharesOf(summary, 'totalMilliseconds');
  return (
    <div className="flex flex-col gap-2.5">
      <StackedRow
        name={translate('reportsSessionsCountLabel')}
        total={String(summary.sessionCount)}
        shares={countShares}
        whole={summary.sessionCount}
      />
      <StackedRow
        name={translate('reportsSessionsTimeLabel')}
        total={translateReportDuration(summary.totalMilliseconds)}
        shares={timeShares}
        whole={summary.totalMilliseconds}
      />
    </div>
  );
}

function SessionsBody({ summary }: { summary: SessionSummary }) {
  const average = translateDurationWithSeconds(summary.averageMilliseconds);
  const longest = translateDurationWithSeconds(summary.longestMilliseconds);
  return (
    <>
      <StackedRows summary={summary} />
      <ul className="flex flex-wrap gap-x-3 gap-y-2">
        {GROUPS.map((style) => (
          <LegendEntry key={style.key} style={style} group={summary[style.key]} />
        ))}
      </ul>
      <SessionsInsight summary={summary} />
      <p className="text-muted-foreground text-[11px]">
        {translate('reportsSessionsNote', [average, longest])}
      </p>
    </>
  );
}

/**
 * "Sessions": how many sessions the range had and how the time splits between short, medium and
 * long ones, as two bars (by count and by time), a legend with each group's average and one
 * sentence on the long sessions. A session is one continuous stretch on a site.
 */
export function SessionsCard({ summary }: { summary: SessionSummary | null }) {
  return (
    <ReportCard labelledBy="reports-sessions-title" className="gap-5">
      <ReportCardHeader
        id="reports-sessions-title"
        title={translate('reportsSessionsTitle')}
        subtitle={translate('reportsSessionsSubtitle')}
      />
      {summary === null ? (
        <p className="text-muted-foreground text-xs">{translate('reportsSessionsEmpty')}</p>
      ) : (
        <SessionsBody summary={summary} />
      )}
    </ReportCard>
  );
}
