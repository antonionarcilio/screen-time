import { compareWithPrevious, type VariationDelta } from './observed-variation';

export interface OutsideListSummary {
  outsideMilliseconds: number;
  /** Share of the total time (monitored plus outside the list), rounded to a whole percent. */
  sharePercent: number;
  /** Absent when there is no earlier period to compare with, or it had no time. */
  change?: { delta: VariationDelta; previousMilliseconds: number };
}

interface OutsideListSummaryInput {
  outsideMilliseconds: number;
  monitoredMilliseconds: number;
  /** Undefined when the period has no period before it (everything retained). */
  previousOutsideMilliseconds: number | undefined;
}

/**
 * The three figures above the Discover table: time outside the list, its share of all recorded
 * time, and its change against the previous period.
 *
 * @example summarizeOutsideList({ outsideMilliseconds: 7, monitoredMilliseconds: 93, previousOutsideMilliseconds: undefined }).sharePercent // 7
 */
export function summarizeOutsideList(input: OutsideListSummaryInput): OutsideListSummary {
  const { outsideMilliseconds, monitoredMilliseconds, previousOutsideMilliseconds } = input;
  const total = outsideMilliseconds + monitoredMilliseconds;
  const summary: OutsideListSummary = {
    outsideMilliseconds,
    sharePercent: total === 0 ? 0 : Math.round((outsideMilliseconds / total) * 100),
  };
  if (!previousOutsideMilliseconds) return summary;
  const delta = compareWithPrevious(outsideMilliseconds, previousOutsideMilliseconds);
  return { ...summary, change: { delta, previousMilliseconds: previousOutsideMilliseconds } };
}
