import type { TodaySummary } from '@/core/reporting/today-summary';
import { translate } from '@/platform/translate';
import { formatClockDuration } from '@/core/reporting/format-duration';

function SiteRow({ site }: { site: TodaySummary['sites'][number] }) {
  const percent = Math.round(site.share * 100);
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="truncate font-medium">{site.displayName}</span>
        <span className="text-muted-foreground shrink-0 tabular-nums">
          {formatClockDuration(site.durationMilliseconds)} · {percent}%
        </span>
      </div>
      <div className="bg-muted h-1.5 overflow-hidden rounded-full" aria-hidden="true">
        <div className="bg-primary h-full" style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}

/** The day's total plus the ranked top sites with their time and share. */
export function TodayTotals({ summary }: { summary: TodaySummary }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-muted-foreground text-sm">{translate('popupTotalLabel')}</p>
        <p className="text-3xl font-semibold tabular-nums">
          {formatClockDuration(summary.totalMilliseconds)}
        </p>
      </div>
      <section aria-label={translate('popupTopSitesTitle')} className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">{translate('popupTopSitesTitle')}</h2>
        <ul className="flex flex-col gap-3">
          {summary.sites.map((site) => (
            <SiteRow key={site.hostname} site={site} />
          ))}
        </ul>
      </section>
    </div>
  );
}
