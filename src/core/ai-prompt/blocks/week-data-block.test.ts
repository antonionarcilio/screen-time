import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import { buildWeekDataBlock } from './week-data-block';

const build = (dataset = buildFixtureDataset()) =>
  buildWeekDataBlock(dataset, optionsWith({}), FIXTURE_TEXTS);

describe('buildWeekDataBlock', () => {
  it('lists the total, the categories by time and the heaviest and lightest days', () => {
    expect(build()).toBe(
      'Week data:\n' +
        '• Total: 2h 50min · Video 2h (71%) · Uncategorized 50min (29%)\n' +
        '• Heaviest day: Mon 03-02, 2h · lightest day: Fri 03-06, 20min',
    );
  });

  it('skips categories with no time', () => {
    const dataset = buildFixtureDataset();
    dataset.report.categories.push({
      categoryId: 'empty',
      name: 'Empty',
      color: '#000',
      totalMilliseconds: 0,
    });
    expect(build(dataset)).not.toContain('Empty');
  });

  it('ignores days without time when picking the lightest day', () => {
    expect(build()).not.toContain('lightest day: Sun');
  });

  it('is omitted when the period has no time at all', () => {
    const dataset = buildFixtureDataset();
    const empty = { ...dataset.report, totalMilliseconds: 0, categories: [], sites: [] };
    empty.days = dataset.report.days.map((day) => ({ ...day, totalMilliseconds: 0 }));
    expect(build({ ...dataset, report: empty })).toBeNull();
  });
});
