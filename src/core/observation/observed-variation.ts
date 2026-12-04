export type VariationDelta = { kind: 'new' } | { kind: 'up' | 'down' | 'flat'; percent: number };

export interface WeeklyBar {
  /** Share of the site's busiest week, from 0 (no time) to 1. */
  heightRatio: number;
  isCurrent: boolean;
}

export interface SiteVariation {
  bars: WeeklyBar[];
  delta: VariationDelta;
}

/**
 * How a period changed against the one before: "new" when the earlier one had no time at all
 * (a percentage of zero means nothing), otherwise the rounded percent and its direction. A change
 * that rounds to 0% is "flat".
 *
 * @example compareWithPrevious(140, 100) // { kind: 'up', percent: 40 }
 */
export function compareWithPrevious(current: number, previous: number): VariationDelta {
  if (previous === 0) return current === 0 ? { kind: 'flat', percent: 0 } : { kind: 'new' };
  const percent = Math.round((Math.abs(current - previous) / previous) * 100);
  if (percent === 0) return { kind: 'flat', percent: 0 };
  return { kind: current > previous ? 'up' : 'down', percent };
}

/**
 * The weekly sparkline of a site and its badge: one bar per week scaled to the busiest of them,
 * the last (current) week flagged, and the last week compared with the one before it.
 *
 * @example buildSiteVariation([0, 10, 20, 40]).delta // { kind: 'up', percent: 100 }
 */
export function buildSiteVariation(weeklyMilliseconds: readonly number[]): SiteVariation {
  if (weeklyMilliseconds.length < 2) {
    throw new Error(
      `Invalid weekly series: got ${JSON.stringify(weeklyMilliseconds)}, expected at least 2 weekly totals`,
    );
  }
  const busiest = Math.max(...weeklyMilliseconds);
  const lastIndex = weeklyMilliseconds.length - 1;
  const current = weeklyMilliseconds[lastIndex] ?? 0;
  const previous = weeklyMilliseconds[lastIndex - 1] ?? 0;
  return {
    bars: weeklyMilliseconds.map((milliseconds, index) => ({
      heightRatio: busiest === 0 ? 0 : milliseconds / busiest,
      isCurrent: index === lastIndex,
    })),
    delta: compareWithPrevious(current, previous),
  };
}
