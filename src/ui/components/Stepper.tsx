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
}

interface StepButtonProps {
  label: string;
  icon: ReactNode;
  target: number;
  disabled: boolean;
  onChange: (target: number) => void;
}

function StepButton({ label, icon, target, disabled, onChange }: StepButtonProps) {
  return (
    <Button
      variant="outline"
      size="icon-sm"
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(target)}
    >
      {icon}
    </Button>
  );
}

/**
 * Minus, value, plus. Reports the next value but never one outside `min` and `max`, and disables
 * the button that would leave the range.
 *
 * @example <Stepper value={30} step={15} min={15} onChange={setMinutes} decrementLabel="Less" incrementLabel="More" />
 */
export function Stepper({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  ...labels
}: StepperProps) {
  const down = { target: Math.max(min, value - step), disabled: value <= min, onChange };
  const up = { target: Math.min(max, value + step), disabled: value >= max, onChange };
  return (
    <div data-slot="stepper" className="flex items-center gap-2">
      <StepButton label={labels.decrementLabel} icon={<MinusIcon />} {...down} />
      <span className="min-w-10 text-center text-[13px] font-medium tabular-nums">
        {(labels.formatValue ?? String)(value)}
      </span>
      <StepButton label={labels.incrementLabel} icon={<PlusIcon />} {...up} />
    </div>
  );
}
