import type { PromptBlockBuilder } from '../block-signature';
import { weekdayOf } from '../../reporting/local-calendar';
import type { RangeReport } from '../../reporting/range-report';
import { MINIMUM_WEEKS_WITH_DATA } from '../prompt-availability';
import { formatMilliseconds, SEPARATOR, weekdayName } from '../prompt-formatting';
import { fillTemplate } from '../prompt-texts';

const MAXIMUM_WEEKS = 4;

interface WeekdayAverage {
  weekday: number;
  averageMilliseconds: number;
}

interface WeekdayAccumulator {
  milliseconds: number;
  occurrences: number;
}

function accumulateByWeekday(weeks: readonly RangeReport[]): Map<number, WeekdayAccumulator> {
  const accumulators = new Map<number, WeekdayAccumulator>();
  for (const { day, totalMilliseconds } of weeks.flatMap((week) => week.days)) {
    const weekday = weekdayOf(day);
    const previous = accumulators.get(weekday) ?? { milliseconds: 0, occurrences: 0 };
    accumulators.set(weekday, {
      milliseconds: previous.milliseconds + totalMilliseconds,
      occurrences: previous.occurrences + 1,
    });
  }
  return accumulators;
}

// Averaged per occurrence of the weekday, so a missing week does not drag the mean down.
function averageByWeekday(weeks: readonly RangeReport[]): WeekdayAverage[] {
  return [...accumulateByWeekday(weeks)]
    .map(([weekday, { milliseconds, occurrences }]) => ({
      weekday,
      averageMilliseconds: milliseconds / occurrences,
    }))
    .sort((left, right) => left.weekday - right.weekday);
}

// The earliest weekday wins a tie, so the text is stable.
function heaviestWeekday(weeks: readonly RangeReport[]): WeekdayAverage {
  const [first, ...others] = averageByWeekday(weeks);
  if (first === undefined)
    throw new Error('Cannot pick a heaviest weekday: expected at least one week with days');
  return others.reduce(
    (best, candidate) =>
      candidate.averageMilliseconds > best.averageMilliseconds ? candidate : best,
    first,
  );
}

/**
 * Block 5: total per week over up to the last 4 weeks and the weekday that is heaviest on average,
 * so the AI sees a pattern and not only this week's snapshot. Left out when the switch is off or
 * fewer than 2 of those weeks have time.
 *
 * @example buildHistoryBlock(dataset, options, texts) // 'History: total per week 30min · 1h · 2h 20min · 2h 50min (current). ...'
 */
export const buildHistoryBlock: PromptBlockBuilder = (dataset, options, texts) => {
  const weeks = dataset.weeklyReports.slice(-MAXIMUM_WEEKS);
  const weeksWithData = weeks.filter((week) => week.totalMilliseconds > 0);
  if (!options.includeHistory || weeksWithData.length < MINIMUM_WEEKS_WITH_DATA) return null;
  const heaviest = heaviestWeekday(weeks);
  const totals = weeks.map((week, index) => {
    const formatted = formatMilliseconds(texts, week.totalMilliseconds);
    return index === weeks.length - 1 ? `${formatted} (${texts.historyCurrentSuffix})` : formatted;
  });
  return fillTemplate(texts.history, {
    totals: totals.join(SEPARATOR),
    weekday: weekdayName(texts, heaviest.weekday),
    duration: formatMilliseconds(texts, heaviest.averageMilliseconds),
  });
};
