import { useId, type ReactNode } from 'react';

interface StatProps {
  label: string;
  value: ReactNode;
}

/**
 * A figure with its caption above it.
 *
 * @example <Stat label="Today" value="1 h 24 min" />
 */
export function Stat({ label, value }: StatProps) {
  const labelIdentifier = useId();
  return (
    <div role="group" aria-labelledby={labelIdentifier} className="flex flex-col gap-1">
      <span id={labelIdentifier} className="text-muted-foreground text-xs font-medium">
        {label}
      </span>
      <span className="text-foreground text-[22px] leading-tight font-semibold tracking-tight">
        {value}
      </span>
    </div>
  );
}
