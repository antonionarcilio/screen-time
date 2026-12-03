import { useId } from 'react';
import { OBSERVED_PERIODS, type ObservedPeriod } from '@/core/observation/observed-period';
import { translate } from '@/platform/translate';
import { SectionHeaderActions } from '@/ui/components/SectionHeaderActions';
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

function PeriodOptions() {
  return OBSERVED_PERIODS.map((option) => (
    <option key={option} value={option}>
      {translate(PERIOD_MESSAGE_NAMES[option])}
    </option>
  ));
}

interface DiscoverPeriodSelectProps {
  period: ObservedPeriod;
  onChange: (period: ObservedPeriod) => void;
}

/**
 * Native select (keyboard and screen reader operable for free) that picks the period of the totals;
 * it sits in the page header, where the prototype puts it, so its label is for screen readers only.
 */
export function DiscoverPeriodSelect({ period, onChange }: DiscoverPeriodSelectProps) {
  const selectId = useId();
  return (
    <SectionHeaderActions>
      <Label htmlFor={selectId} className="sr-only">
        {translate('discoverPeriodLabel')}
      </Label>
      <NativeSelect
        id={selectId}
        value={period}
        onChange={(event) => isObservedPeriod(event.target.value) && onChange(event.target.value)}
      >
        <PeriodOptions />
      </NativeSelect>
    </SectionHeaderActions>
  );
}
