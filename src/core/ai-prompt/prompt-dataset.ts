import type { RangeReport } from '../reporting/range-report';

/** Sessions of the period, already summed up by the (future) sessions report. */
export interface SessionsSummary {
  sessionCount: number;
  averageMilliseconds: number;
  longestMilliseconds: number;
  /** Sessions shorter than one minute. */
  shortSessionCount: number;
}

/** One limit that ran out during the period. */
export interface LimitExhaustion {
  /** Display name of the limit's site or category; only ever printed when site names are on. */
  targetName: string;
  exhaustedDays: number;
  /** Mean local time the allowance ran out, in minutes since midnight. */
  averageMinuteOfDay: number;
  extraMinutes: number;
}

/** Adherence to the enabled limits over the period (the future limit-adherence report). */
export interface LimitAdherenceSummary {
  /** Enabled limits times days of the period. */
  limitDays: number;
  daysWithinLimit: number;
  periodDays: number;
  exhaustions: LimitExhaustion[];
}

/**
 * Everything the prompt builder reads, already aggregated by the reporting modules. Optional
 * parts are null while their report does not exist or has nothing to say; the matching block
 * is then left out.
 */
export interface PromptDataset {
  report: RangeReport;
  /** The complete period right before `report`, same number of days; null when unavailable. */
  previousReport: RangeReport | null;
  /** Up to 4 consecutive weekly reports, oldest first; the last one is the current week. */
  weeklyReports: readonly RangeReport[];
  sessions: SessionsSummary | null;
  limitAdherence: LimitAdherenceSummary | null;
}
