export type PromptGoal = 'lessDistraction' | 'planWeek' | 'patterns';

/** A whole week reads "na semana de", any other range reads "no período de". */
export type PromptPeriodKind = 'week' | 'period';

export const MAXIMUM_CONTEXT_LENGTH = 500;

export interface PromptOptions {
  periodKind: PromptPeriodKind;
  /** Free text from the user; blank means no context block. */
  context: string;
  compareWithPrevious: boolean;
  includeHistory: boolean;
  includeSessions: boolean;
  includeLimits: boolean;
  /** The only switch that lets site identifiers into the text; off unless the user opts in. */
  includeSiteNames: boolean;
  goal: PromptGoal;
}

/** Spec defaults: everything on except the site names. */
export const DEFAULT_PROMPT_OPTIONS: PromptOptions = {
  periodKind: 'week',
  context: '',
  compareWithPrevious: true,
  includeHistory: true,
  includeSessions: true,
  includeLimits: true,
  includeSiteNames: false,
  goal: 'lessDistraction',
};
