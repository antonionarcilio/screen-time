import { resolveObservedDayRange } from './observed-period';

describe('resolveObservedDayRange', () => {
  it('has no bound for everything retained', () => {
    expect(resolveObservedDayRange('retained', Date.UTC(2026, 0, 15), 'UTC')).toBeUndefined();
  });

  it.each([
    ['last7days', { firstDay: '2026-01-09', lastDay: '2026-01-15' }],
    ['last30days', { firstDay: '2025-12-17', lastDay: '2026-01-15' }],
  ] as const)('%s is the N local days ending today, today included', (period, expected) => {
    expect(resolveObservedDayRange(period, Date.UTC(2026, 0, 15, 12), 'UTC')).toEqual(expected);
  });

  it('follows the local day of the time zone, not the UTC day', () => {
    const twoInTheMorningUtc = Date.UTC(2026, 0, 15, 2);
    expect(resolveObservedDayRange('last7days', twoInTheMorningUtc, 'America/Sao_Paulo')).toEqual({
      firstDay: '2026-01-08',
      lastDay: '2026-01-14',
    });
    expect(resolveObservedDayRange('last7days', twoInTheMorningUtc, 'Asia/Tokyo')).toEqual({
      firstDay: '2026-01-09',
      lastDay: '2026-01-15',
    });
  });
});
