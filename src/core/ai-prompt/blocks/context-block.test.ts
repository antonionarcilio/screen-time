import { buildFixtureDataset, FIXTURE_TEXTS, optionsWith } from '../prompt-fixtures';
import { MAXIMUM_CONTEXT_LENGTH } from '../prompt-options';
import { buildContextBlock } from './context-block';

const build = (context: string) =>
  buildContextBlock(buildFixtureDataset(), optionsWith({ context }), FIXTURE_TEXTS);

describe('buildContextBlock', () => {
  it('quotes the trimmed text of the user', () => {
    expect(build('  I work night shifts \n')).toBe('User context: I work night shifts');
  });

  it('is omitted when the text is blank', () => {
    expect(build('')).toBeNull();
    expect(build('   \n ')).toBeNull();
  });

  it('rejects text longer than the limit, naming the length', () => {
    expect(() => build('x'.repeat(MAXIMUM_CONTEXT_LENGTH + 1))).toThrow(
      `got ${MAXIMUM_CONTEXT_LENGTH + 1} characters`,
    );
  });
});
