import type { PromptBlockBuilder } from '../block-signature';
import type { DayTotal, RangeReport } from '../../reporting/range-report';
import {
  categoryLabel,
  daysWithTime,
  formatDayLabel,
  formatMilliseconds,
  percentOf,
  SEPARATOR,
} from '../prompt-formatting';
import { fillTemplate, type PromptTexts } from '../prompt-texts';

function describeCategories(report: RangeReport, texts: PromptTexts): string {
  return report.categories
    .filter((category) => category.totalMilliseconds > 0)
    .map((category) =>
      fillTemplate(texts.weekDataCategory, {
        name: categoryLabel(texts, category),
        duration: formatMilliseconds(texts, category.totalMilliseconds),
        percent: percentOf(category.totalMilliseconds, report.totalMilliseconds),
      }),
    )
    .join(SEPARATOR);
}

// The first day wins a tie, so the text does not flip between runs.
function pickDay(
  days: readonly DayTotal[],
  isBetter: (candidate: number, best: number) => boolean,
) {
  return days.reduce((best, day) =>
    isBetter(day.totalMilliseconds, best.totalMilliseconds) ? day : best,
  );
}

function describeExtremes(report: RangeReport, texts: PromptTexts): string {
  const days = daysWithTime(report.days);
  const heaviest = pickDay(days, (candidate, best) => candidate > best);
  const lightest = pickDay(days, (candidate, best) => candidate < best);
  return fillTemplate(texts.weekDataExtremes, {
    heavyDay: formatDayLabel(texts, heaviest.day),
    heavyDuration: formatMilliseconds(texts, heaviest.totalMilliseconds),
    lightDay: formatDayLabel(texts, lightest.day),
    lightDuration: formatMilliseconds(texts, lightest.totalMilliseconds),
  });
}

/**
 * Block 3: total, categories by time (zero ones left out) and the heaviest and lightest days.
 * Only totals and category names; never a site. Null when the period has no time, because the
 * block would have nothing to say (the UI disables copying in that case).
 *
 * @example buildWeekDataBlock(dataset, options, texts) // 'Week data:\n• Total: 2h 50min · Video 2h (71%) ...'
 */
export const buildWeekDataBlock: PromptBlockBuilder = ({ report }, _options, texts) => {
  if (report.totalMilliseconds === 0) return null;
  const totalLine = fillTemplate(texts.weekDataTotal, {
    total: formatMilliseconds(texts, report.totalMilliseconds),
    categories: describeCategories(report, texts),
  });
  return [texts.weekDataTitle, totalLine, describeExtremes(report, texts)].join('\n');
};
