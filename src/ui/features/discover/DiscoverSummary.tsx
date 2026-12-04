import type { OutsideListSummary } from '@/core/observation/discover-summary';
import type { ObservedPeriod } from '@/core/observation/observed-period';
import { translate } from '@/platform/translate';
import { Stat } from '@/ui/components/Stat';
import { translateDuration } from '@/ui/lib/translate-duration';
import { translateVariationDelta } from '@/ui/lib/translate-variation-delta';

// The figures of this strip are 14px in the prototype, smaller than the 22px default of a Stat.
const FIGURE_CLASS = 'text-sm leading-normal tracking-normal';

interface DiscoverSummaryProps {
  summary: OutsideListSummary;
  period: ObservedPeriod;
}

function ChangeStat({ summary, period }: DiscoverSummaryProps) {
  const { change } = summary;
  if (!change) return null;
  const captionName =
    period === 'thisWeek' ? 'discoverStatVsPreviousWeek' : 'discoverStatVsPreviousPeriod';
  const growth = change.delta.kind === 'up' ? 'text-primary' : undefined;
  return (
    <Stat
      valueFirst
      valueClassName={`${FIGURE_CLASS} ${growth ?? ''}`}
      label={translate(captionName, [translateDuration(change.previousMilliseconds)])}
      value={translateVariationDelta(change.delta)}
    />
  );
}

/**
 * Strip above the table: the time spent outside the monitored list in the chosen period, its share
 * of all recorded time and how it changed against the period before.
 *
 * @example <DiscoverSummary summary={view.summary} period="thisWeek" />
 */
export function DiscoverSummary({ summary, period }: DiscoverSummaryProps) {
  const outsideName = period === 'thisWeek' ? 'discoverStatOutsideThisWeek' : 'discoverTotalLabel';
  return (
    <div className="bg-background flex items-center gap-8 rounded-lg border px-5 py-3.5">
      <Stat
        valueFirst
        valueClassName={FIGURE_CLASS}
        label={translate(outsideName)}
        value={translateDuration(summary.outsideMilliseconds)}
      />
      <Stat
        valueFirst
        valueClassName={FIGURE_CLASS}
        label={translate('discoverStatShare')}
        value={`${summary.sharePercent}%`}
      />
      <ChangeStat summary={summary} period={period} />
    </div>
  );
}
