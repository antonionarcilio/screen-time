import { cn } from '@/ui/lib/utils';

export interface SegmentedOption {
  value: string;
  label: string;
}

interface SegmentedControlProps {
  options: readonly SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  /** Names the group for assistive technology. */
  label: string;
}

const SEGMENT_BASE = 'rounded-sm border px-3 py-1.5 text-[13px] leading-4 transition-colors';
const SEGMENT_CHOSEN = 'bg-background text-foreground border-border font-medium';
const SEGMENT_IDLE = 'text-muted-foreground hover:text-foreground border-transparent';

function Segment(props: {
  option: SegmentedOption;
  chosen: boolean;
  onChange: (value: string) => void;
}) {
  const { option, chosen } = props;
  return (
    <button
      type="button"
      aria-pressed={chosen}
      className={cn(SEGMENT_BASE, chosen ? SEGMENT_CHOSEN : SEGMENT_IDLE)}
      onClick={() => props.onChange(option.value)}
    >
      {option.label}
    </button>
  );
}

/**
 * Row of mutually exclusive choices in a muted track, the chosen one raised as in the prototype's
 * period switcher. Each choice is a toggle button (`aria-pressed`), so it reads like the other
 * choice buttons of the page and works with Tab, Enter and Space.
 *
 * @example <SegmentedControl label="Range" value="week" onChange={setRange} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />
 */
export function SegmentedControl({ options, value, onChange, label }: SegmentedControlProps) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="segmented-control"
      className="bg-muted inline-flex flex-wrap gap-0.5 rounded-md p-[3px]"
    >
      {options.map((option) => (
        <Segment
          key={option.value}
          option={option}
          chosen={option.value === value}
          onChange={onChange}
        />
      ))}
    </div>
  );
}
