import { buildRangeReport, type ReportedInterval } from '../reporting/range-report';
import { addDays } from '../reporting/local-calendar';
import type { PromptDataset } from './prompt-dataset';
import { DEFAULT_PROMPT_OPTIONS, type PromptOptions } from './prompt-options';
import type { PromptTexts } from './prompt-texts';

/** Hostnames and names that sit in the fixture data; privacy tests look for each of them. */
export const FIXTURE_IDENTIFIERS = [
  'youtube.com',
  'www.youtube.com',
  'YouTube',
  'facebook.com',
  'news.example.org',
] as const;

export const FIXTURE_TEXTS: PromptTexts = {
  durationUnits: { hour: 'h', minute: 'min', lessThanOneMinute: '<1 min' },
  weekdayNames: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  formatDay: (day) => day.slice(5),
  uncategorized: 'Uncategorized',
  instructionWeek: 'Coach. Week {start} to {end}.',
  instructionPeriod: 'Coach. Period {start} to {end}.',
  context: 'User context: {text}',
  weekDataTitle: 'Week data:',
  weekDataTotal: '• Total: {total} · {categories}',
  weekDataCategory: '{name} {duration} ({percent}%)',
  weekDataExtremes:
    '• Heaviest day: {heavyDay}, {heavyDuration} · lightest day: {lightDay}, {lightDuration}',
  comparison: 'Comparison with {label}: {previousTotal} ({delta}). {categoryDeltas}',
  comparisonLabelWeek: 'the previous week',
  comparisonLabelPeriod: 'the previous period',
  comparisonCategory: '{name} {delta}',
  history: 'History: total per week {totals}. Heaviest weekday on average: {weekday} ({duration}).',
  historyCurrentSuffix: 'current',
  sessions:
    'Sessions: {count} · average {average} · longest {longest} · {percent}% under 1 minute.',
  limits: 'Limits: {within} of {total} days within the limit ({percent}%). {summary}',
  limitExhaustedOne:
    'One limit was reached on {days} of {periodDays} days, around {time}, with {extra} extra min.',
  limitExhaustedMany:
    '{count} limits were reached on up to {days} of {periodDays} days, around {time}, with {extra} extra min.',
  limitExhaustedNamed:
    '{target} was reached on {days} of {periodDays} days, around {time}, with {extra} extra min.',
  siteNames: 'Top sites: {sites}',
  siteName: '{name} {duration}',
  goals: {
    lessDistraction: 'Goal: less distraction.',
    planWeek: 'Goal: plan the next week.',
    patterns: 'Goal: understand my patterns.',
  },
  responseFormat:
    'Answer with: 1) what changed, 2) main concern, 3) three actions. Separate facts from assumptions.',
};

const MINUTE = 60_000;
const WEEK_START = '2026-03-02';

function dayStart(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

/** One interval of `minutes` on `hostname`, starting at 10:00 UTC of the day `offset` days after `weekStart`. */
function intervalOn(
  weekStart: string,
  offset: number,
  hostname: string,
  minutes: number,
): ReportedInterval {
  const startedAt = dayStart(addDays(weekStart, offset)) + 10 * 60 * MINUTE;
  return { hostname, startedAt, endedAt: startedAt + minutes * MINUTE };
}

const RULES = [
  {
    id: 'rule-youtube',
    hostnamePattern: 'youtube.com',
    displayName: 'YouTube',
    categoryId: 'category-video',
  },
];
const CATEGORIES = [{ id: 'category-video', name: 'Video', color: '#f00' }];

function weekReport(
  weekStart: string,
  minutesByOffset: readonly (readonly [number, string, number])[],
) {
  return buildRangeReport({
    intervals: minutesByOffset.map(([offset, hostname, minutes]) =>
      intervalOn(weekStart, offset, hostname, minutes),
    ),
    rules: RULES,
    categories: CATEGORIES,
    range: { firstDay: weekStart, lastDay: addDays(weekStart, 6) },
    timeZone: 'UTC',
  });
}

const CURRENT_WEEK_DAYS = [
  [0, 'youtube.com', 120],
  [2, 'facebook.com', 30],
  [4, 'news.example.org', 20],
] as const;
const PREVIOUS_WEEK_DAYS = [
  [0, 'www.youtube.com', 100],
  [2, 'facebook.com', 40],
] as const;

const FIXTURE_SESSIONS = {
  sessionCount: 40,
  averageMilliseconds: 4 * MINUTE,
  longestMilliseconds: 35 * MINUTE,
  shortSessionCount: 10,
};

const FIXTURE_LIMIT_ADHERENCE = {
  limitDays: 14,
  daysWithinLimit: 10,
  periodDays: 7,
  exhaustions: [
    {
      targetName: 'youtube.com',
      exhaustedDays: 4,
      averageMinuteOfDay: 20 * 60 + 5,
      extraMinutes: 12,
    },
  ],
};

/**
 * Four weeks, the last one 2026-03-02..08. Current week: Monday 120 min YouTube, Wednesday 30 min
 * facebook.com, Friday 20 min news.example.org (170 min; heaviest Monday, lightest Friday).
 * Previous week: Monday 100 min YouTube plus 40 min facebook.com.
 */
export function buildFixtureDataset(): PromptDataset {
  const current = weekReport(WEEK_START, CURRENT_WEEK_DAYS);
  const previous = weekReport('2026-02-23', PREVIOUS_WEEK_DAYS);
  return {
    report: current,
    previousReport: previous,
    weeklyReports: [
      weekReport('2026-02-09', [[1, 'youtube.com', 30]]),
      weekReport('2026-02-16', [[1, 'youtube.com', 60]]),
      previous,
      current,
    ],
    sessions: FIXTURE_SESSIONS,
    limitAdherence: FIXTURE_LIMIT_ADHERENCE,
  };
}

export function optionsWith(overrides: Partial<PromptOptions>): PromptOptions {
  return { ...DEFAULT_PROMPT_OPTIONS, ...overrides };
}
