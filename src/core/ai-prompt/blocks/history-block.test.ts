import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import type { PromptDataset } from '../prompt-dataset';
import { buildHistoryBlock } from './history-block';

const build = (dataset: PromptDataset, overrides = {}) =>
  buildHistoryBlock(dataset, optionsWith(overrides), FIXTURE_TEXTS);

const emptyWeek = (dataset: PromptDataset) => ({
  ...dataset.report,
  totalMilliseconds: 0,
  days: dataset.report.days.map((day) => ({ ...day, totalMilliseconds: 0 })),
});

describe('buildHistoryBlock', () => {
  it('lists the weekly totals, marks the current week and names the heaviest weekday on average', () => {
    expect(build(buildFixtureDataset())).toBe(
      'History: total per week 30min · 1h · 2h 20min · 2h 50min (current). ' +
        'Heaviest weekday on average: Mon (55min).',
    );
  });

  it('uses only the last four weeks', () => {
    const dataset = buildFixtureDataset();
    const withFive = { ...dataset, weeklyReports: [dataset.report, ...dataset.weeklyReports] };
    expect(build(withFive)).toContain('total per week 30min ·');
  });

  it('is omitted when the switch is off', () => {
    expect(build(buildFixtureDataset(), { includeHistory: false })).toBeNull();
  });

  it('is omitted with fewer than two weeks that have data', () => {
    const dataset = buildFixtureDataset();
    const onlyCurrent = [emptyWeek(dataset), emptyWeek(dataset), dataset.report];
    expect(build({ ...dataset, weeklyReports: onlyCurrent })).toBeNull();
    expect(build({ ...dataset, weeklyReports: [] })).toBeNull();
  });
});
