import type { PromptDataset } from './prompt-dataset';

/** The history block needs at least this many of the last weeks to have time (spec, block 5). */
export const MINIMUM_WEEKS_WITH_DATA = 2;

/** Which optional blocks have data behind them; the UI disables the switch of the others. */
export interface PromptAvailability {
  history: boolean;
  sessions: boolean;
  limits: boolean;
}

/**
 * Which switches can do anything for this dataset, so the card never offers a block the builder
 * would silently leave out.
 *
 * @example getPromptAvailability(dataset).sessions // false until the sessions report exists
 */
export function getPromptAvailability(dataset: PromptDataset): PromptAvailability {
  const weeksWithData = dataset.weeklyReports.filter((week) => week.totalMilliseconds > 0);
  return {
    history: weeksWithData.length >= MINIMUM_WEEKS_WITH_DATA,
    sessions: dataset.sessions !== null && dataset.sessions.sessionCount > 0,
    limits: dataset.limitAdherence !== null && dataset.limitAdherence.limitDays > 0,
  };
}
