import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import { buildSiteNamesBlock } from './site-names-block';

const build = (dataset = buildFixtureDataset(), overrides = {}) =>
  buildSiteNamesBlock(
    dataset,
    optionsWith({ includeSiteNames: true, ...overrides }),
    FIXTURE_TEXTS,
  );

describe('buildSiteNamesBlock', () => {
  it('lists rule names, or the raw hostname without a rule, by time', () => {
    expect(build()).toBe('Top sites: YouTube 2h · facebook.com 30min · news.example.org 20min');
  });

  it('keeps only the five most used sites', () => {
    const dataset = buildFixtureDataset();
    const sites = Array.from({ length: 7 }, (_, index) => ({
      siteKey: `site-${index}`,
      displayName: `Site ${index}`,
      categoryId: null,
      totalMilliseconds: (7 - index) * 60_000,
    }));
    const block = build({ ...dataset, report: { ...dataset.report, sites } });
    expect(block).toContain('Site 4 3min');
    expect(block).not.toContain('Site 5');
  });

  it('is omitted when the switch is off', () => {
    expect(build(buildFixtureDataset(), { includeSiteNames: false })).toBeNull();
  });

  it('is omitted when there are no sites', () => {
    const dataset = buildFixtureDataset();
    expect(build({ ...dataset, report: { ...dataset.report, sites: [] } })).toBeNull();
  });
});
