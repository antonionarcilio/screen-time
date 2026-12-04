import { compareWithYesterday, type DayComparison } from './day-comparison';
import type { LocalDayKey } from './local-calendar';
import type { CategoryTotal, RangeReport } from './range-report';

export interface DayPairing {
  day: LocalDayKey;
  currentMilliseconds: number;
  /** Time on the day at the same position of the previous week; 0 without a previous week. */
  previousMilliseconds: number;
}

export interface CategoryComparison {
  categoryId: string | null;
  name: string | null;
  color: string | null;
  comparison: DayComparison;
}

export interface WeeklyComparison {
  days: DayPairing[];
  total: DayComparison;
  /** Categories of the current week that also had time in the previous one. */
  categories: CategoryComparison[];
}

function pairDays(current: RangeReport, previous: RangeReport | null): DayPairing[] {
  return current.days.map((entry, index) => ({
    day: entry.day,
    currentMilliseconds: entry.totalMilliseconds,
    previousMilliseconds: previous?.days[index]?.totalMilliseconds ?? 0,
  }));
}

function previousCategoryMilliseconds(previous: RangeReport | null, category: CategoryTotal) {
  const match = previous?.categories.find((entry) => entry.categoryId === category.categoryId);
  return match?.totalMilliseconds ?? 0;
}

function compareCategories(current: RangeReport, previous: RangeReport | null) {
  return current.categories
    .map((category) => ({
      categoryId: category.categoryId,
      name: category.name,
      color: category.color,
      comparison: compareWithYesterday(
        category.totalMilliseconds,
        previousCategoryMilliseconds(previous, category),
      ),
    }))
    .filter((entry) => entry.comparison.direction !== 'unavailable');
}

/**
 * This week against the previous one: day by day, in total and per category. The reports are the
 * same filtered ones the charts use, so the comparison never disagrees with them. A category
 * with no time last week is left out (a percentage of zero says nothing).
 *
 * @example compareWeeks(currentWeekReport, previousWeekReport).total // { direction: 'up', percent: 11 }
 */
export function compareWeeks(current: RangeReport, previous: RangeReport | null): WeeklyComparison {
  return {
    days: pairDays(current, previous),
    total: compareWithYesterday(current.totalMilliseconds, previous?.totalMilliseconds ?? 0),
    categories: compareCategories(current, previous),
  };
}
