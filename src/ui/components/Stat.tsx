import { useId, type ReactNode } from 'react';

interface StatProps {
  label: string;
  value: ReactNode;
  /** Draws the figure above its caption (the Discover summary); the DOM order, and so the reading order, is unchanged. */
  valueFirst?: boolean;
}

/**
 * A figure with its caption above it.
 *
 * @example <Stat label="Today" value="1 h 24 min" />
 */
export function Stat({ label, value, valueFirst = false }: StatProps) {
  const labelIdentifier = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelIdentifier}
      className={valueFirst ? 'flex flex-col-reverse gap-1' : 'flex flex-col gap-1'}
    >
      <span id={labelIdentifier} className="text-muted-foreground text-xs font-medium">
        {label}
      </span>
      <span className="text-foreground text-[22px] leading-tight font-semibold tracking-tight">
        {value}
      </span>
    </div>
  );
}
