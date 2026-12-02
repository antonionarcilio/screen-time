import { useId } from 'react';
import { OBSERVED_PERIODS, type ObservedPeriod } from '@/core/observation/observed-period';
import { translate } from '@/platform/translate';
import { Label } from '@/ui/components/ui/label';
import { NativeSelect } from '@/ui/components/ui/native-select';

const PERIOD_MESSAGE_NAMES: Record<ObservedPeriod, string> = {
  last7days: 'discoverPeriodLast7Days',
  last30days: 'discoverPeriodLast30Days',
  retained: 'discoverPeriodRetained',
};

function isObservedPeriod(value: string): value is ObservedPeriod {
  return (OBSERVED_PERIODS as readonly string[]).includes(value);
}

interface DiscoverPeriodSelectProps {
  period: ObservedPeriod;
  onChange: (period: ObservedPeriod) => void;
}

/** Native select (keyboard and screen reader operable for free) that picks the period of the totals. */
export function DiscoverPeriodSelect({ period, onChange }: DiscoverPeriodSelectProps) {
  const selectId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={selectId}>{translate('discoverPeriodLabel')}</Label>
      <NativeSelect
        id={selectId}
        value={period}
        onChange={(event) => isObservedPeriod(event.target.value) && onChange(event.target.value)}
      >
        {OBSERVED_PERIODS.map((option) => (
          <option key={option} value={option}>
            {translate(PERIOD_MESSAGE_NAMES[option])}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
