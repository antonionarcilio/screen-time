import { buildSiteVariation, compareWithPrevious } from './observed-variation';

describe('compareWithPrevious', () => {
  it.each([
    [140, 100, { kind: 'up', percent: 40 }],
    [88, 100, { kind: 'down', percent: 12 }],
    [100, 100, { kind: 'flat', percent: 0 }],
    [0, 100, { kind: 'down', percent: 100 }],
    [301, 300, { kind: 'flat', percent: 0 }],
  ] as const)('%s against %s is %j', (current, previous, expected) => {
    expect(compareWithPrevious(current, previous)).toEqual(expected);
  });

  it('is new when there was no time in the previous period', () => {
    expect(compareWithPrevious(5, 0)).toEqual({ kind: 'new' });
  });

  it('is flat when neither period has time', () => {
    expect(compareWithPrevious(0, 0)).toEqual({ kind: 'flat', percent: 0 });
  });
});

describe('buildSiteVariation', () => {
  it('scales the bars to the largest week and marks the last one as current', () => {
    const variation = buildSiteVariation([0, 10, 20, 40]);
    expect(variation.bars).toEqual([
      { heightRatio: 0, isCurrent: false },
      { heightRatio: 0.25, isCurrent: false },
      { heightRatio: 0.5, isCurrent: false },
      { heightRatio: 1, isCurrent: true },
    ]);
  });

  it('draws every bar empty when there is no time at all', () => {
    expect(buildSiteVariation([0, 0, 0, 0]).bars.map((bar) => bar.heightRatio)).toEqual([
      0, 0, 0, 0,
    ]);
  });

  it('compares the last week with the one before it', () => {
    expect(buildSiteVariation([0, 0, 0, 30]).delta).toEqual({ kind: 'new' });
    expect(buildSiteVariation([0, 0, 50, 25]).delta).toEqual({ kind: 'down', percent: 50 });
  });

  it('rejects a series with fewer than two weeks, naming it', () => {
    expect(() => buildSiteVariation([5])).toThrow('[5]');
  });
});
