import { weeklyTotalsByHostname } from './observed-weekly-totals';

const WINDOWS = [
  { firstDay: '2026-03-01', lastDay: '2026-03-04' },
  { firstDay: '2026-03-08', lastDay: '2026-03-11' },
];

describe('weeklyTotalsByHostname', () => {
  it('sums each hostname inside every window and ignores days between windows', () => {
    const totals = weeklyTotalsByHostname(
      [
        { day: '2026-03-02', hour: 9, hostname: 'a.com', milliseconds: 5 },
        { day: '2026-03-03', hour: 9, hostname: 'a.com', milliseconds: 7 },
        { day: '2026-03-06', hour: 9, hostname: 'a.com', milliseconds: 100 },
        { day: '2026-03-09', hour: 10, hostname: 'a.com', milliseconds: 4 },
        { day: '2026-03-09', hour: 10, hostname: 'b.com', milliseconds: 9 },
      ],
      WINDOWS,
    );
    expect(totals.get('a.com')).toEqual([12, 4]);
    expect(totals.get('b.com')).toEqual([0, 9]);
  });

  it('has no entry for a hostname without time in any window', () => {
    const totals = weeklyTotalsByHostname(
      [{ day: '2026-02-01', hour: 1, hostname: 'old.com', milliseconds: 5 }],
      WINDOWS,
    );
    expect(totals.size).toBe(0);
  });
});
