import type { ActiveSiteDescription } from '@/core/active-site/describe-active-site';
import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import { formatCompactClockDuration } from '@/core/reporting/format-duration';
import { translate } from '@/platform/translate';
import { Progress } from '@/ui/components/ui/progress';
import { cn } from '@/ui/lib/utils';
import { translateDuration } from '@/ui/lib/translate-duration';
import { percentUsed } from './limit-text';

const COUNTER_TONES = {
  ok: { counter: 'text-foreground', bar: undefined },
  near: { counter: 'text-feedback-warning-text-strong', bar: 'bg-category-amber' },
  exhausted: { counter: 'text-feedback-danger-text', bar: 'bg-destructive' },
} as const;

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-1 flex-col gap-0.5">
      <span className="text-muted-foreground text-[11px] leading-tight">{label}</span>
      <span className="text-[13px] leading-tight font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function SiteFigures({ site }: { site: ActiveSiteDescription }) {
  return (
    <>
      <Figure label={translate('popupStatVisits')} value={String(site.visitCount)} />
      <Figure
        label={translate('popupStatSession')}
        value={formatCompactClockDuration(site.currentSessionMilliseconds)}
      />
    </>
  );
}

/** The remaining-time counter and its bar: the card's headline when the site has a limit. */
export function LimitCounter({ limit }: { limit: ActiveSiteLimit }) {
  const tone = COUNTER_TONES[limit.state];
  return (
    <>
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-[11px] leading-tight">
          {translate('popupRemainingToday')}
        </span>
        <span className={cn('text-[30px] leading-tight font-semibold tabular-nums', tone.counter)}>
          {formatCompactClockDuration(limit.remainingMilliseconds)}
        </span>
      </div>
      <Progress value={percentUsed(limit)} indicatorClassName={tone.bar} />
    </>
  );
}

/** Used, limit, visits and the running session of a site that has a limit. */
export function LimitStats(props: { site: ActiveSiteDescription; limit: ActiveSiteLimit }) {
  const { site, limit } = props;
  const used = formatCompactClockDuration(limit.usedMilliseconds);
  return (
    <div className="flex gap-2">
      <Figure label={translate('popupStatUsed')} value={used} />
      <Figure
        label={translate('popupStatLimit')}
        value={translateDuration(limit.allowanceMilliseconds)}
      />
      <SiteFigures site={site} />
    </div>
  );
}

/** The card of a monitored site with no limit: the time on the site and its visits. */
export function PlainSiteFigures({ site }: { site: ActiveSiteDescription }) {
  return (
    <>
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-[11px] leading-tight">
          {translate('popupUsedOnSiteToday')}
        </span>
        <span className="text-[30px] leading-tight font-semibold tabular-nums">
          {translateDuration(site.usedTodayMilliseconds)}
        </span>
      </div>
      <div className="flex gap-2">
        <SiteFigures site={site} />
      </div>
    </>
  );
}
