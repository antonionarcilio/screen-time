import type { PromptGoal } from '@/core/ai-prompt/prompt-options';
import { fillTemplate, type PromptTexts } from '@/core/ai-prompt/prompt-texts';
import { translate } from '@/platform/translate';

const WEEKDAY_MESSAGE_NAMES = [
  'aiPromptWeekdaySunday',
  'aiPromptWeekdayMonday',
  'aiPromptWeekdayTuesday',
  'aiPromptWeekdayWednesday',
  'aiPromptWeekdayThursday',
  'aiPromptWeekdayFriday',
  'aiPromptWeekdaySaturday',
] as const;

const GOAL_MESSAGE_NAMES: Record<PromptGoal, string> = {
  lessDistraction: 'aiPromptTextGoalLessDistraction',
  planWeek: 'aiPromptTextGoalPlanWeek',
  patterns: 'aiPromptTextGoalPatterns',
};

// "2026-03-09" becomes the short day of the language, "09/03" or "03/09".
function formatShortDay(day: string): string {
  const [, month = '', dayOfMonth = ''] = day.split('-');
  return fillTemplate(translate('aiPromptDayFormat'), { month, day: dayOfMonth });
}

function readGoalTexts(): Record<PromptGoal, string> {
  return {
    lessDistraction: translate(GOAL_MESSAGE_NAMES.lessDistraction),
    planWeek: translate(GOAL_MESSAGE_NAMES.planWeek),
    patterns: translate(GOAL_MESSAGE_NAMES.patterns),
  };
}

function readWeekTemplates() {
  return {
    instructionWeek: translate('aiPromptTextInstructionWeek'),
    instructionPeriod: translate('aiPromptTextInstructionPeriod'),
    context: translate('aiPromptTextContext'),
    weekDataTitle: translate('aiPromptTextWeekDataTitle'),
    weekDataTotal: translate('aiPromptTextWeekDataTotal'),
    weekDataCategory: translate('aiPromptTextWeekDataCategory'),
    weekDataExtremes: translate('aiPromptTextWeekDataExtremes'),
  };
}

function readComparisonTemplates() {
  return {
    comparison: translate('aiPromptTextComparison'),
    comparisonLabelWeek: translate('aiPromptTextComparisonLabelWeek'),
    comparisonLabelPeriod: translate('aiPromptTextComparisonLabelPeriod'),
    comparisonCategory: translate('aiPromptTextComparisonCategory'),
    history: translate('aiPromptTextHistory'),
    historyCurrentSuffix: translate('aiPromptTextHistoryCurrentSuffix'),
  };
}

function readClosingTemplates() {
  return {
    sessions: translate('aiPromptTextSessions'),
    limits: translate('aiPromptTextLimits'),
    limitExhaustedOne: translate('aiPromptTextLimitExhaustedOne'),
    limitExhaustedMany: translate('aiPromptTextLimitExhaustedMany'),
    limitExhaustedNamed: translate('aiPromptTextLimitExhaustedNamed'),
    siteNames: translate('aiPromptTextSiteNames'),
    siteName: translate('aiPromptTextSiteName'),
    responseFormat: translate('aiPromptTextResponseFormat'),
  };
}

/**
 * The sentences of the prompt in the language the extension shows, resolved from the message
 * catalog because the core builder has no access to it.
 *
 * @example buildPrompt(dataset, options, readPromptTexts()).text
 */
export function readPromptTexts(): PromptTexts {
  return {
    durationUnits: {
      hour: translate('durationHourUnit'),
      minute: translate('durationMinuteUnit'),
      lessThanOneMinute: translate('durationLessThanOneMinute'),
    },
    weekdayNames: WEEKDAY_MESSAGE_NAMES.map((name) => translate(name)),
    formatDay: formatShortDay,
    uncategorized: translate('categoryUncategorized'),
    goals: readGoalTexts(),
    ...readWeekTemplates(),
    ...readComparisonTemplates(),
    ...readClosingTemplates(),
  };
}
