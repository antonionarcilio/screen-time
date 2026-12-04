import { chartAxisTicks } from './chart-axis-ticks';

const hours = (count: number) => count * 3_600_000;

describe('chartAxisTicks', () => {
  it('starts at zero and ends above the largest value, in two-hour steps for a six-hour day', () => {
    expect(chartAxisTicks(hours(6) + 25 * 60_000)).toEqual([
      0,
      hours(2),
      hours(4),
      hours(6),
      hours(8),
    ]);
  });

  it('uses finer steps for small values', () => {
    expect(chartAxisTicks(hours(1))).toEqual(
      [0, 15, 30, 45, 60].map((minutes) => minutes * 60_000),
    );
  });

  it('draws a single useful step when there is no time at all', () => {
    expect(chartAxisTicks(0)).toEqual([0, 15 * 60_000]);
  });
});
