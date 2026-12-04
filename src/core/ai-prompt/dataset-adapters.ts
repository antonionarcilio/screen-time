import type { LimitAdherence } from '../limits/limit-adherence';
import type { SessionSummary } from '../reporting/session-summary';
import type { LimitAdherenceSummary, SessionsSummary } from './prompt-dataset';

/**
 * The sessions of the Sessions card in the shape the prompt's sessions block reads, so the card
 * and the prompt never count differently.
 *
 * @example toSessionsSummary(summarizeSessions(input))
 */
export function toSessionsSummary(summary: SessionSummary | null): SessionsSummary | null {
  if (summary === null) return null;
  return {
    sessionCount: summary.sessionCount,
    averageMilliseconds: summary.averageMilliseconds,
    longestMilliseconds: summary.longestMilliseconds,
    shortSessionCount: summary.underOneMinuteCount,
  };
}

/**
 * The adherence table's numbers in the shape the prompt's limits block reads; null while no limit
 * is enabled, so the block (and its switch) stay off.
 *
 * @example toLimitAdherenceSummary(summarizeLimitAdherence(input))
 */
export function toLimitAdherenceSummary(adherence: LimitAdherence): LimitAdherenceSummary | null {
  if (adherence.limitDays === 0) return null;
  return {
    limitDays: adherence.limitDays,
    daysWithinLimit: adherence.daysWithinLimit,
    periodDays: adherence.periodDays,
    exhaustions: adherence.exhaustions,
  };
}
