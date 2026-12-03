import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import { formatCompactClockDuration } from '@/core/reporting/format-duration';
import { translate } from '@/platform/translate';
import { Badge } from '@/ui/components/ui/badge';
import { Progress } from '@/ui/components/ui/progress';
import { cn } from '@/ui/lib/utils';
import { limitScopeText, percentUsed } from './limit-text';

const BAR_TONES = {
  ok: undefined,
  near: 'bg-category-amber',
  exhausted: 'bg-destructive',
} as const;
const REMAINING_TONES = {
  ok: 'text-muted-foreground',
  near: 'text-feedback-warning-text-strong font-semibold',
  exhausted: 'text-feedback-danger-text font-semibold',
} as const;

function RemainingTime({ limit }: { limit: ActiveSiteLimit }) {
  const remaining = formatCompactClockDuration(limit.remainingMilliseconds);
  const className = cn('shrink-0 text-xs leading-tight tabular-nums', REMAINING_TONES[limit.state]);
  return <span className={className}>{translate('popupLimitRemaining', [remaining])}</span>;
}

function LimitName({ limit, isCurrentSite }: { limit: ActiveSiteLimit; isCurrentSite: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="truncate text-[13px] leading-tight font-semibold">{limit.targetName}</span>
      {isCurrentSite && (
        <Badge tone="success" className="leading-tight">
          {translate('popupLimitCurrentSite')}
        </Badge>
      )}
    </div>
  );
}

function LimitEntryHeader(props: { limit: ActiveSiteLimit; isCurrentSite: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <LimitName {...props} />
      <RemainingTime limit={props.limit} />
    </div>
  );
}

function LimitEntry({ limit, isCurrentSite }: { limit: ActiveSiteLimit; isCurrentSite: boolean }) {
  return (
    <li className="flex flex-col gap-1.5">
      <LimitEntryHeader limit={limit} isCurrentSite={isCurrentSite} />
      <Progress value={percentUsed(limit)} indicatorClassName={BAR_TONES[limit.state]} />
      <span className="text-muted-foreground text-[11px] leading-tight">
        {limitScopeText(limit, false)}
      </span>
    </li>
  );
}

interface LimitsTabProps {
  limits: readonly ActiveSiteLimit[];
  currentLimitId: string | undefined;
}

/**
 * The Limits tab: every Limit of the day with a bar and the time left, the one the Active site
 * card follows (the First-to-exhaust of the site) marked as the current site.
 *
 * @example <LimitsTab limits={snapshot.limitsOfTheDay} currentLimitId={snapshot.site?.limit?.limitId} />
 */
export function LimitsTab({ limits, currentLimitId }: LimitsTabProps) {
  if (limits.length === 0) {
    return (
      <p className="text-muted-foreground text-xs leading-tight">{translate('popupLimitsEmpty')}</p>
    );
  }
  const isCurrent = (limit: ActiveSiteLimit) => limit.limitId === currentLimitId;
  return (
    <ul aria-label={translate('popupTabLimits')} className="flex flex-col gap-3">
      {limits.map((limit) => (
        <LimitEntry key={limit.limitId} limit={limit} isCurrentSite={isCurrent(limit)} />
      ))}
    </ul>
  );
}
