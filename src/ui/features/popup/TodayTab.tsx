import { TrendingDownIcon, TrendingUpIcon, MinusIcon } from 'lucide-react';
import type { DayComparison } from '@/core/reporting/day-comparison';
import type { TodayOverview } from '@/core/reporting/today-overview';
import { translate } from '@/platform/translate';
import { translateDuration } from '@/ui/lib/translate-duration';
import { HourlyBars } from './HourlyBars';

function comparisonText(comparison: DayComparison): string | null {
  const percent = String(comparison.percent);
  if (comparison.direction === 'up') return translate('popupComparisonUp', [percent]);
  if (comparison.direction === 'down') return translate('popupComparisonDown', [percent]);
  return comparison.direction === 'same' ? translate('popupComparisonSame') : null;
}

const COMPARISON_ICONS = { up: TrendingUpIcon, down: TrendingDownIcon, same: MinusIcon } as const;

function Comparison({ comparison }: { comparison: DayComparison }) {
  const text = comparisonText(comparison);
  if (text === null || comparison.direction === 'unavailable') return null;
  const Icon = COMPARISON_ICONS[comparison.direction];
  return (
    <span className="text-muted-foreground flex items-center gap-1 text-[11px] leading-tight">
      <Icon className="text-accent size-3" aria-hidden="true" />
      {text}
    </span>
  );
}

function TopSiteRow({ site }: { site: TodayOverview['topSites'][number] }) {
  return (
    <li className="flex items-baseline justify-between gap-2 text-xs leading-tight">
      <span className="truncate">{site.displayName}</span>
      <span className="text-muted-foreground shrink-0">
        {translateDuration(site.durationMilliseconds)}
      </span>
    </li>
  );
}

function TopSites({ overview }: { overview: TodayOverview }) {
  if (overview.topSites.length === 0) {
    return (
      <p className="text-muted-foreground text-xs leading-tight">{translate('popupEmptyNoData')}</p>
    );
  }
  return (
    <section className="flex flex-col gap-1.5" aria-label={translate('popupTopSites')}>
      <h2 className="text-muted-foreground text-[11px] leading-tight font-medium">
        {translate('popupTopSites')}
      </h2>
      <ul className="flex flex-col gap-1.5">
        {overview.topSites.map((site) => (
          <TopSiteRow key={site.hostname} site={site} />
        ))}
      </ul>
    </section>
  );
}

function TotalRow({ overview }: { overview: TodayOverview }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-baseline gap-2">
        <span className="text-lg leading-tight font-semibold">
          {translateDuration(overview.totalMilliseconds)}
        </span>
        <span className="text-muted-foreground text-xs leading-tight">
          {translate('popupTotalToday')}
        </span>
      </div>
      <Comparison comparison={overview.comparison} />
    </div>
  );
}

/**
 * The Today tab: the day's total with its comparison to yesterday, the hourly bars (left out
 * while the limit editor is open, to keep the popup short) and the top sites.
 */
export function TodayTab({ overview, showChart }: { overview: TodayOverview; showChart: boolean }) {
  const { hourlyMilliseconds, currentHour } = overview;
  return (
    <div className="flex flex-col gap-3.5">
      <TotalRow overview={overview} />
      {showChart && (
        <HourlyBars hourlyMilliseconds={hourlyMilliseconds} currentHour={currentHour} />
      )}
      <TopSites overview={overview} />
    </div>
  );
}
