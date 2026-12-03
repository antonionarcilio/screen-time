import type { ObservedHostnameTotal } from '@/core/observation/observed-totals';
import { translate } from '@/platform/translate';
import { Stat } from '@/ui/components/Stat';
import { translateDuration } from '@/ui/lib/translate-duration';

/**
 * Strip above the table with the time spent outside the monitored list in the chosen period.
 *
 * @example <DiscoverSummary totals={totals} />
 */
export function DiscoverSummary({ totals }: { totals: readonly ObservedHostnameTotal[] }) {
  const milliseconds = totals.reduce((sum, total) => sum + total.milliseconds, 0);
  return (
    <div className="bg-background flex items-center rounded-lg border px-5 py-3.5">
      <Stat
        valueFirst
        label={translate('discoverTotalLabel')}
        value={translateDuration(milliseconds)}
      />
    </div>
  );
}
