import type { PromptBlockBuilder } from '../block-signature';
import type { CategoryTotal, RangeReport } from '../../reporting/range-report';
import { categoryLabel, formatMilliseconds, percentOf, SEPARATOR } from '../prompt-formatting';
import { fillTemplate, type PromptTexts } from '../prompt-texts';

// Under this base a percentage exaggerates ("+300%" for 3 extra minutes), so the gap is shown instead.
const MINIMUM_BASE_FOR_PERCENT_MILLISECONDS = 10 * 60_000;

function signOf(difference: number): string {
  if (difference === 0) return '';
  return difference > 0 ? '+' : '-';
}

function formatDelta(texts: PromptTexts, current: number, previous: number): string {
  const difference = current - previous;
  if (previous < MINIMUM_BASE_FOR_PERCENT_MILLISECONDS) {
    return `${signOf(difference)}${formatMilliseconds(texts, Math.abs(difference))}`;
  }
  return `${signOf(difference)}${Math.abs(percentOf(difference, previous))}%`;
}

function timeByCategory(report: RangeReport): Map<string | null, number> {
  return new Map(report.categories.map((entry) => [entry.categoryId, entry.totalMilliseconds]));
}

// Categories that only existed in the previous period still show up (as a drop to zero).
function categoriesToCompare(current: RangeReport, previous: RangeReport): CategoryTotal[] {
  const currentIds = new Set(current.categories.map((entry) => entry.categoryId));
  const previousOnly = previous.categories.filter((entry) => !currentIds.has(entry.categoryId));
  return [...current.categories, ...previousOnly].filter((entry) => entry.totalMilliseconds > 0);
}

function describeCategoryDeltas(
  current: RangeReport,
  previous: RangeReport,
  texts: PromptTexts,
): string {
  const currentTimes = timeByCategory(current);
  const previousTimes = timeByCategory(previous);
  return categoriesToCompare(current, previous)
    .map(({ categoryId, name }) =>
      fillTemplate(texts.comparisonCategory, {
        name: categoryLabel(texts, { name }),
        delta: formatDelta(
          texts,
          currentTimes.get(categoryId) ?? 0,
          previousTimes.get(categoryId) ?? 0,
        ),
      }),
    )
    .join(SEPARATOR);
}

/**
 * Block 4: change against the complete previous period, in total and per category (no sites).
 * Left out when the switch is off, there is no previous report or it holds no time.
 *
 * @example buildComparisonBlock(dataset, options, texts) // 'Comparison with the previous week: 2h 20min (+21%). Video +20%'
 */
export const buildComparisonBlock: PromptBlockBuilder = (dataset, options, texts) => {
  const { report, previousReport } = dataset;
  if (!options.compareWithPrevious || previousReport === null) return null;
  if (previousReport.totalMilliseconds === 0) return null;
  return fillTemplate(texts.comparison, {
    label: options.periodKind === 'week' ? texts.comparisonLabelWeek : texts.comparisonLabelPeriod,
    previousTotal: formatMilliseconds(texts, previousReport.totalMilliseconds),
    delta: formatDelta(texts, report.totalMilliseconds, previousReport.totalMilliseconds),
    categoryDeltas: describeCategoryDeltas(report, previousReport, texts),
  });
};
