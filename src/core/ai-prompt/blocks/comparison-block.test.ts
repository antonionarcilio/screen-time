import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import type { PromptDataset } from '../prompt-dataset';
import { buildComparisonBlock } from './comparison-block';

const MINUTE = 60_000;
const build = (dataset: PromptDataset, overrides = {}) =>
  buildComparisonBlock(dataset, optionsWith(overrides), FIXTURE_TEXTS);

function withTotals(current: number, previous: number): PromptDataset {
  const dataset = buildFixtureDataset();
  const scale = (report: PromptDataset['report'], total: number) => ({
    ...report,
    totalMilliseconds: total,
    categories: [{ categoryId: null, name: null, color: null, totalMilliseconds: total }],
  });
  return {
    ...dataset,
    report: scale(dataset.report, current),
    previousReport: scale(dataset.report, previous),
  };
}

describe('buildComparisonBlock', () => {
  it('shows the previous total and the signed percentage per total and category', () => {
    expect(build(buildFixtureDataset())).toBe(
      'Comparison with the previous week: 2h 20min (+21%). Video +20% · Uncategorized +25%',
    );
  });

  it('shows a decrease with a minus sign', () => {
    expect(build(withTotals(90 * MINUTE, 120 * MINUTE))).toContain('(-25%)');
  });

  it('shows the absolute difference when the base is under 10 minutes', () => {
    expect(build(withTotals(16 * MINUTE, 8 * MINUTE))).toContain(
      '8min (+8min). Uncategorized +8min',
    );
  });

  it('names the period when the range is not a week', () => {
    expect(build(buildFixtureDataset(), { periodKind: 'period' })).toContain('the previous period');
  });

  it('is omitted when the switch is off', () => {
    expect(build(buildFixtureDataset(), { compareWithPrevious: false })).toBeNull();
  });

  it('is omitted without a previous report or when it has no time', () => {
    expect(build({ ...buildFixtureDataset(), previousReport: null })).toBeNull();
    expect(build(withTotals(60 * MINUTE, 0))).toBeNull();
  });
});
