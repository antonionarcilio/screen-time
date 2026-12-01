/** Fixed by the product (spec #19): the share of the allowance at which the icon starts warning. */
export const WARNING_THRESHOLD = 0.8;

export interface WarningInput {
  /** Milliseconds used today, the interval in progress included. */
  usageMilliseconds: number;
  /** Effective allowance: the base allowance plus any extra minutes granted today. */
  allowanceMilliseconds: number;
  enabled: boolean;
}

/** A limit that is close to running out: how much of the allowance is used, as a whole percent. */
export interface LimitWarning {
  /** Rounded down, so it never reads 100% while the limit still has time left. */
  percentUsed: number;
}

// Whole percents keep the comparison in integer arithmetic, away from float edge cases at 80%.
function thresholdPercent(threshold: number): number {
  return Math.round(threshold * 100);
}

function isUsable(input: WarningInput): boolean {
  return input.enabled && input.allowanceMilliseconds > 0 && input.usageMilliseconds >= 0;
}

/**
 * The warning a limit deserves right now: at or above the threshold of its effective allowance and
 * not yet exhausted. A paused limit, an exhausted one (the block takes over) and one below the
 * threshold have none. Never reads the clock or any browser API.
 *
 * @example limitWarning({ usageMilliseconds: 51 * 60_000, allowanceMilliseconds: 60 * 60_000, enabled: true }) // { percentUsed: 85 }
 */
export function limitWarning(
  input: WarningInput,
  threshold = WARNING_THRESHOLD,
): LimitWarning | null {
  if (!isUsable(input)) return null;
  const { usageMilliseconds, allowanceMilliseconds } = input;
  if (usageMilliseconds >= allowanceMilliseconds) return null;
  if (usageMilliseconds * 100 < allowanceMilliseconds * thresholdPercent(threshold)) return null;
  return { percentUsed: Math.floor((usageMilliseconds * 100) / allowanceMilliseconds) };
}

/**
 * The epoch millisecond at which the usage will reach the threshold if time keeps counting from
 * `now`, or null when the limit is paused or already at or above the threshold (nothing left to
 * wait for). `now` is passed in because the core never reads the clock.
 *
 * @example warningStartsAt({ usageMilliseconds: 0, allowanceMilliseconds: 600_000, enabled: true }, now) // now + 480_000
 */
export function warningStartsAt(
  input: WarningInput,
  now: number,
  threshold = WARNING_THRESHOLD,
): number | null {
  if (!isUsable(input)) return null;
  const percent = thresholdPercent(threshold);
  const thresholdUsage = Math.ceil((input.allowanceMilliseconds * percent) / 100);
  if (input.usageMilliseconds >= thresholdUsage) return null;
  return now + (thresholdUsage - input.usageMilliseconds);
}
