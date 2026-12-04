import { summarizeOutsideList } from './discover-summary';

describe('summarizeOutsideList', () => {
  it('gives the share of the total time, monitored plus outside, rounded', () => {
    const summary = summarizeOutsideList({
      outsideMilliseconds: 7,
      monitoredMilliseconds: 93,
      previousOutsideMilliseconds: undefined,
    });
    expect(summary.sharePercent).toBe(7);
    expect(summary.outsideMilliseconds).toBe(7);
  });

  it('has a zero share when nothing was recorded at all', () => {
    const summary = summarizeOutsideList({
      outsideMilliseconds: 0,
      monitoredMilliseconds: 0,
      previousOutsideMilliseconds: undefined,
    });
    expect(summary.sharePercent).toBe(0);
  });

  it('compares with the previous period and keeps its total for the caption', () => {
    const summary = summarizeOutsideList({
      outsideMilliseconds: 118,
      monitoredMilliseconds: 0,
      previousOutsideMilliseconds: 100,
    });
    expect(summary.change).toEqual({
      delta: { kind: 'up', percent: 18 },
      previousMilliseconds: 100,
    });
  });

  it('shows no change when there is no previous period or it had no time', () => {
    const base = { outsideMilliseconds: 10, monitoredMilliseconds: 0 };
    expect(
      summarizeOutsideList({ ...base, previousOutsideMilliseconds: undefined }).change,
    ).toBeUndefined();
    expect(
      summarizeOutsideList({ ...base, previousOutsideMilliseconds: 0 }).change,
    ).toBeUndefined();
  });
});
