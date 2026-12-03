interface StepProgressProps {
  current: number;
  total: number;
  /** Caption under the bars, already translated ("Step 2 of 4"). */
  label: string;
}

function StepBars({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: total }, (_, index) => (
        <div
          key={index}
          data-filled={index < current}
          className="data-[filled=false]:bg-border bg-accent h-1 flex-1 rounded-sm"
        />
      ))}
    </div>
  );
}

/**
 * Segmented progress of a multi-step flow (the "Stepper" of prumo.pen): one bar per step, the
 * first `current` filled.
 *
 * @example <StepProgress current={2} total={4} label="Step 2 of 4" />
 */
export function StepProgress({ current, total, label }: StepProgressProps) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuenow={current}
      aria-valuemax={total}
      aria-valuetext={label}
      className="flex w-full flex-col gap-2"
    >
      <StepBars current={current} total={total} />
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
    </div>
  );
}
