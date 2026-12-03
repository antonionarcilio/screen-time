import { formatDuration } from '../reporting/format-duration';
import { weekdayOf, type LocalDayKey } from '../reporting/local-calendar';
import type { CategoryTotal, DayTotal } from '../reporting/range-report';
import type { PromptTexts } from './prompt-texts';

export const SEPARATOR = ' · ';

export function formatMilliseconds(texts: PromptTexts, milliseconds: number): string {
  return formatDuration(milliseconds, texts.durationUnits);
}

export function weekdayName(texts: PromptTexts, weekday: number): string {
  const name = texts.weekdayNames[weekday];
  if (name === undefined) {
    throw new Error(
      `Missing weekday name: got index ${weekday} with ${texts.weekdayNames.length} names, expected 7 (Sunday first)`,
    );
  }
  return name;
}

/** "Mon 03-02": the weekday keeps long ranges readable, the date pins which one it is. */
export function formatDayLabel(texts: PromptTexts, day: LocalDayKey): string {
  return `${weekdayName(texts, weekdayOf(day))} ${texts.formatDay(day)}`;
}

export function categoryLabel(texts: PromptTexts, category: Pick<CategoryTotal, 'name'>): string {
  return category.name ?? texts.uncategorized;
}

/** Rounded whole percent; the parts may add up to 99 or 101, which the spec accepts. */
export function percentOf(part: number, whole: number): number {
  return Math.round((part / whole) * 100);
}

export function daysWithTime(days: readonly DayTotal[]): DayTotal[] {
  return days.filter((day) => day.totalMilliseconds > 0);
}
