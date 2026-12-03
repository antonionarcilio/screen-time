import { useId, type ReactNode } from 'react';
import { cn } from '@/ui/lib/utils';

interface StatProps {
  label: string;
  value: ReactNode;
  /** Overrides the figure's classes, e.g. a larger size where the stat sits alone in a card. */
  valueClassName?: string;
}

/**
 * A figure with its caption above it.
 *
 * @example <Stat label="Today" value="1 h 24 min" />
 */
export function Stat({ label, value, valueClassName }: StatProps) {
  const labelIdentifier = useId();
  return (
    <div role="group" aria-labelledby={labelIdentifier} className="flex flex-col gap-1">
      <span id={labelIdentifier} className="text-muted-foreground text-xs font-medium">
        {label}
      </span>
      <span
        className={cn(
          'text-foreground text-[22px] leading-tight font-semibold tracking-tight',
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}
