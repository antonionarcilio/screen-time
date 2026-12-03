import { CompassIcon } from 'lucide-react';
import type { ObservedPeriod } from '@/core/observation/observed-period';
import { translate } from '@/platform/translate';
import { EmptyState } from '@/ui/components/EmptyState';

/**
 * What the Discover tab shows when the mode is on and the chosen period holds no observed site.
 *
 * @example <DiscoverEmptyState period="retained" />
 */
export function DiscoverEmptyState({ period }: { period: ObservedPeriod }) {
  const isWholeRetention = period === 'retained';
  return (
    <EmptyState
      icon={CompassIcon}
      title={translate(isWholeRetention ? 'discoverEmptyTitle' : 'discoverEmptyPeriodTitle')}
      description={translate(isWholeRetention ? 'discoverEmpty' : 'discoverEmptyPeriod')}
    />
  );
}
