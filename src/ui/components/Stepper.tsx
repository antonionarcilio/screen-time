import type { ReactNode } from 'react';
import { MinusIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/ui/components/ui/button';

interface StepperProps {
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible names for the two buttons; the caller translates them. */
  decrementLabel: string;
  incrementLabel: string;
  formatValue?: (value: number) => string;
  /** "field" stretches into one bordered field with the buttons at its ends (the popup editor). */
  layout?: 'compact' | 'field';
}

interface StepButtonProps {
  label: string;
  icon: ReactNode;
  target: number;
  disabled: boolean;
  variant: 'outline' | 'ghost';
  size: 'icon-sm' | 'icon-xs';
  onChange: (target: number) => void;
}

function StepButton({ label, icon, target, disabled, variant, size, onChange }: StepButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(target)}
    >
      {icon}
    </Button>
  );
}

const COMPACT_CLASS_NAME = 'flex items-center gap-2';
const FIELD_CLASS_NAME =
  'bg-background flex w-full items-center justify-between rounded-md border px-1.5 py-1 [&_svg]:size-4';

/**
 * Minus, value, plus. Reports the next value but never one outside `min` and `max`, and disables
 * the button that would leave the range.
 *
 * @example <Stepper value={30} step={15} min={15} onChange={setMinutes} decrementLabel="Less" incrementLabel="More" />
 */
export function Stepper(props: StepperProps) {
  const { value, onChange, min = -Infinity, max = Infinity, step = 1 } = props;
  const isField = props.layout === 'field';
  const shared = {
    variant: isField ? 'ghost' : 'outline',
    size: isField ? 'icon-xs' : 'icon-sm',
    onChange,
  } as const;
  const down = { target: Math.max(min, value - step), disabled: value <= min, ...shared };
  const up = { target: Math.min(max, value + step), disabled: value >= max, ...shared };
  return (
    <div data-slot="stepper" className={isField ? FIELD_CLASS_NAME : COMPACT_CLASS_NAME}>
      <StepButton label={props.decrementLabel} icon={<MinusIcon />} {...down} />
      <span className="min-w-10 text-center text-[13px] font-medium tabular-nums">
        {(props.formatValue ?? String)(value)}
      </span>
      <StepButton label={props.incrementLabel} icon={<PlusIcon />} {...up} />
    </div>
  );
}
