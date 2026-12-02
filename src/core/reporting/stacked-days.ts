import type { RangeReport } from './range-report';
import type { LocalDayKey } from './local-calendar';

// Not a valid category id (ids are UUIDs), so it never collides with a real category's key.
export const UNCATEGORIZED_KEY = 'uncategorized';

export interface StackedDay {
  day: LocalDayKey;
  totalMilliseconds: number;
  /** Milliseconds per category key; a category with no time that day has no entry. */
  byCategory: Record<string, number>;
}

/** The key a category stacks under: its id, or `UNCATEGORIZED_KEY` for the null bucket. */
export function categoryKeyOf(categoryId: string | null): string {
  return categoryId ?? UNCATEGORIZED_KEY;
}

/**
 * One entry per day of the range (empty days included, in order), each with its time split by
 * category, ready to feed a stacked bar chart. Pure pivot of the report's already filtered totals.
 *
 * @example toStackedDays(report)[0]?.byCategory // { 'category-id': 3_600_000, uncategorized: 60_000 }
 */
export function toStackedDays(report: Pick<RangeReport, 'days' | 'categoryDays'>): StackedDay[] {
  const byDay = new Map<string, Record<string, number>>();
  for (const entry of report.categoryDays) {
    const forDay = byDay.get(entry.day) ?? {};
    const key = categoryKeyOf(entry.categoryId);
    forDay[key] = (forDay[key] ?? 0) + entry.totalMilliseconds;
    byDay.set(entry.day, forDay);
  }
  return report.days.map(({ day, totalMilliseconds }) => ({
    day,
    totalMilliseconds,
    byCategory: byDay.get(day) ?? {},
  }));
}
