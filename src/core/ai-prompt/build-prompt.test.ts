import { buildPrompt, hasPromptData } from './build-prompt';
import {
  buildFixtureDataset,
  FIXTURE_IDENTIFIERS,
  FIXTURE_TEXTS,
  optionsWith,
} from './prompt-fixtures';

const everythingOff = {
  compareWithPrevious: false,
  includeHistory: false,
  includeSessions: false,
  includeLimits: false,
  includeSiteNames: false,
};
const build = (overrides = {}) =>
  buildPrompt(buildFixtureDataset(), optionsWith(overrides), FIXTURE_TEXTS);

describe('buildPrompt', () => {
  it('with every switch off and no context keeps only blocks 1, 3, 9 and 10', () => {
    expect(build(everythingOff).includedBlocks).toEqual([1, 3, 9, 10]);
  });

  it('with the defaults includes blocks 1 to 7, 9 and 10 in order', () => {
    expect(build().includedBlocks).toEqual([1, 3, 4, 5, 6, 7, 9, 10]);
  });

  it.each([
    ['compareWithPrevious', 4],
    ['includeHistory', 5],
    ['includeSessions', 6],
    ['includeLimits', 7],
    ['includeSiteNames', 8],
  ])('turning %s on adds block %i and nothing else', (switchName, block) => {
    const result = build({ ...everythingOff, [switchName]: true });
    expect(result.includedBlocks).toEqual([1, 3, block, 9, 10].sort((a, b) => a - b));
  });

  it('adds the context block in second place when there is text', () => {
    expect(build({ ...everythingOff, context: 'Night shifts' }).includedBlocks).toEqual([
      1, 2, 3, 9, 10,
    ]);
  });

  it('separates blocks by exactly one blank line and leaves no empty line or placeholder', () => {
    const { text } = build({ includeSiteNames: true, context: 'Night shifts' });
    const blocks = text.split('\n\n');
    expect(blocks).toHaveLength(10);
    expect(text).not.toMatch(/\n\n\n/);
    expect(text.startsWith('\n') || text.endsWith('\n')).toBe(false);
    expect(text).not.toMatch(/[{}]|undefined|null/);
  });

  it('writes the blocks in the order of their number', () => {
    const { text } = build({ includeSiteNames: true, context: 'Night shifts' });
    const markers = [
      'Coach.',
      'User context',
      'Week data:',
      'Comparison',
      'History:',
      'Sessions:',
      'Limits:',
      'Top sites',
      'Goal:',
      'Answer with',
    ];
    const positions = markers.map((marker) => text.indexOf(marker));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(positions).not.toContain(-1);
  });

  it('never contains a hostname or a site name with the default switches', () => {
    const { text } = build();
    for (const identifier of FIXTURE_IDENTIFIERS) expect(text).not.toContain(identifier);
  });

  it('shows site names only after the user turns the site-names switch on', () => {
    const { text } = build({ includeSiteNames: true });
    expect(text).toContain('YouTube');
    expect(text).toContain('facebook.com');
  });
});

describe('hasPromptData', () => {
  it('is true when the period has time', () => {
    expect(hasPromptData(buildFixtureDataset())).toBe(true);
  });

  it('is false when the period has none, so the UI can disable copying', () => {
    const dataset = buildFixtureDataset();
    expect(hasPromptData({ ...dataset, report: { ...dataset.report, totalMilliseconds: 0 } })).toBe(
      false,
    );
  });
});
