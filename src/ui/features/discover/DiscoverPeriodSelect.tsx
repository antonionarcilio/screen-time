import { ChevronDownIcon } from 'lucide-react';
import { useId } from 'react';
import { OBSERVED_PERIODS, type ObservedPeriod } from '@/core/observation/observed-period';
import { translate } from '@/platform/translate';
import { SectionHeaderActions } from '@/ui/components/SectionHeaderActions';
import { Label } from '@/ui/components/ui/label';
import { NativeSelect } from '@/ui/components/ui/native-select';

const PERIOD_MESSAGE_NAMES: Record<ObservedPeriod, string> = {
  thisWeek: 'discoverPeriodThisWeek',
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

function SelectChevron() {
  return (
    <ChevronDownIcon
      className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
      aria-hidden="true"
    />
  );
}

function PeriodSelectWithChevron({
  period,
  onChange,
  selectId,
}: DiscoverPeriodSelectProps & { selectId: string }) {
  return (
    <div className="relative">
      <NativeSelect
        id={selectId}
        value={period}
        className="h-auto min-w-0 appearance-none rounded-md py-2 pr-9 pl-3 text-[13px]"
        onChange={(event) => isObservedPeriod(event.target.value) && onChange(event.target.value)}
      >
        <PeriodOptions />
      </NativeSelect>
      <SelectChevron />
    </div>
  );
}

/**
 * Native select (keyboard and screen reader operable for free) that picks the period of the totals;
 * it sits in the page header, where the prototype puts it, so its label is for screen readers only.
 * The native arrow is replaced by the prototype's chevron, drawn over the select.
 */
export function DiscoverPeriodSelect(props: DiscoverPeriodSelectProps) {
  const selectId = useId();
  return (
    <SectionHeaderActions>
      <Label htmlFor={selectId} className="sr-only">
        {translate('discoverPeriodLabel')}
      </Label>
      <PeriodSelectWithChevron {...props} selectId={selectId} />
    </SectionHeaderActions>
  );
}
