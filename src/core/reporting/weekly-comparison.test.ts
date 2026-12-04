import type { RangeReport } from './range-report';
import { compareWeeks } from './weekly-comparison';

const HOUR = 3_600_000;

function reportOf(
  dayHours: number[],
  categories: { id: string | null; name: string | null; hours: number }[],
): RangeReport {
  const days = dayHours.map((hours, index) => ({
    day: `2026-03-0${index + 1}`,
    totalMilliseconds: hours * HOUR,
  }));
  return {
    range: { firstDay: '2026-03-01', lastDay: `2026-03-0${dayHours.length}` },
    totalMilliseconds: dayHours.reduce((sum, hours) => sum + hours, 0) * HOUR,
    days,
    sites: [],
    categories: categories.map((category) => ({
      categoryId: category.id,
      name: category.name,
      color: '#16724e',
      totalMilliseconds: category.hours * HOUR,
    })),
    categoryDays: [],
    siteOptions: [],
  };
}

describe('compareWeeks', () => {
  const previous = reportOf([1, 1], [{ id: 'work', name: 'Work', hours: 2 }]);

  it('pairs each day with the day at the same position of the previous week', () => {
    const current = reportOf([2, 1], [{ id: 'work', name: 'Work', hours: 3 }]);
    expect(compareWeeks(current, previous).days).toEqual([
      { day: '2026-03-01', currentMilliseconds: 2 * HOUR, previousMilliseconds: HOUR },
      { day: '2026-03-02', currentMilliseconds: HOUR, previousMilliseconds: HOUR },
    ]);
  });

  it('compares the total and each category of the current week', () => {
    const current = reportOf([2, 1], [{ id: 'work', name: 'Work', hours: 3 }]);
    const result = compareWeeks(current, previous);
    expect(result.total).toEqual({ direction: 'up', percent: 50 });
    expect(result.categories).toEqual([
      expect.objectContaining({
        categoryId: 'work',
        comparison: { direction: 'up', percent: 50 },
      }),
    ]);
  });

  it('leaves out a category that has no time in the previous week', () => {
    const current = reportOf([1, 1], [{ id: null, name: null, hours: 2 }]);
    expect(compareWeeks(current, previous).categories).toEqual([]);
  });

  it('has nothing to compare against without a previous week', () => {
    const current = reportOf([1, 1], [{ id: 'work', name: 'Work', hours: 2 }]);
    const result = compareWeeks(current, null);
    expect(result.total.direction).toBe('unavailable');
    expect(result.days.map((entry) => entry.previousMilliseconds)).toEqual([0, 0]);
  });
});
