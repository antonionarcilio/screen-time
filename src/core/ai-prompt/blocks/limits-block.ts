import type { PromptBlockBuilder } from '../block-signature';
import type { LimitAdherenceSummary, LimitExhaustion } from '../prompt-dataset';
import { percentOf } from '../prompt-formatting';
import { fillTemplate, type PromptTexts } from '../prompt-texts';

const MINUTES_PER_HOUR = 60;
const twoDigits = (value: number) => String(Math.floor(value)).padStart(2, '0');

function formatMinuteOfDay(minuteOfDay: number): string {
  const rounded = Math.round(minuteOfDay);
  return `${twoDigits(rounded / MINUTES_PER_HOUR)}:${twoDigits(rounded % MINUTES_PER_HOUR)}`;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function describeNamed(
  exhaustions: readonly LimitExhaustion[],
  periodDays: number,
  texts: PromptTexts,
) {
  return exhaustions
    .map((exhaustion) =>
      fillTemplate(texts.limitExhaustedNamed, {
        target: exhaustion.targetName,
        days: exhaustion.exhaustedDays,
        periodDays,
        time: formatMinuteOfDay(exhaustion.averageMinuteOfDay),
        extra: exhaustion.extraMinutes,
      }),
    )
    .join(' ');
}

// Several limits become one sentence: the most days any of them ran out, the mean time weighted by
// the days each ran out, and the extra minutes added up. Nothing here identifies a target.
function describeAnonymous(
  exhaustions: readonly LimitExhaustion[],
  periodDays: number,
  texts: PromptTexts,
) {
  const totalDays = sum(exhaustions.map((entry) => entry.exhaustedDays));
  const weightedMinutes = sum(
    exhaustions.map((entry) => entry.averageMinuteOfDay * entry.exhaustedDays),
  );
  return fillTemplate(
    exhaustions.length === 1 ? texts.limitExhaustedOne : texts.limitExhaustedMany,
    {
      count: exhaustions.length,
      days: Math.max(...exhaustions.map((entry) => entry.exhaustedDays)),
      periodDays,
      time: formatMinuteOfDay(totalDays === 0 ? 0 : weightedMinutes / totalDays),
      extra: sum(exhaustions.map((entry) => entry.extraMinutes)),
    },
  );
}

function describeExhaustions(
  adherence: LimitAdherenceSummary,
  withNames: boolean,
  texts: PromptTexts,
) {
  const { exhaustions, periodDays } = adherence;
  if (exhaustions.length === 0) return '';
  return withNames
    ? describeNamed(exhaustions, periodDays, texts)
    : describeAnonymous(exhaustions, periodDays, texts);
}

/**
 * Block 7: days within the limit and a summary of the limits that ran out. Targets are named only
 * with the site-names switch on. Left out when the switch is off or there is no adherence report or
 * no enabled limit.
 *
 * @example buildLimitsBlock(dataset, options, texts) // 'Limits: 10 of 14 days within the limit (71%). One limit was reached ...'
 */
export const buildLimitsBlock: PromptBlockBuilder = ({ limitAdherence }, options, texts) => {
  if (!options.includeLimits || limitAdherence === null || limitAdherence.limitDays === 0)
    return null;
  return fillTemplate(texts.limits, {
    within: limitAdherence.daysWithinLimit,
    total: limitAdherence.limitDays,
    percent: percentOf(limitAdherence.daysWithinLimit, limitAdherence.limitDays),
    summary: describeExhaustions(limitAdherence, options.includeSiteNames, texts),
  }).trim();
};
