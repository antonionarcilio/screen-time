import { oldestRetainedDay } from './observed-retention';

describe('oldestRetainedDay', () => {
  it('is the day exactly N days before today, which is kept', () => {
    expect(oldestRetainedDay(Date.UTC(2026, 3, 10, 12), 'UTC', 90)).toBe('2026-01-10');
  });

  it('reads today in the given time zone, not in UTC', () => {
    const lateEveningUtc = Date.UTC(2026, 0, 2, 1); // still Jan 1 in Sao Paulo
    expect(oldestRetainedDay(lateEveningUtc, 'America/Sao_Paulo', 1)).toBe('2025-12-31');
    expect(oldestRetainedDay(lateEveningUtc, 'UTC', 1)).toBe('2026-01-01');
  });

  it('rejects a retention that is not a positive whole number, naming it', () => {
    expect(() => oldestRetainedDay(0, 'UTC', 0)).toThrow(/got 0, expected a positive whole number/);
    expect(() => oldestRetainedDay(0, 'UTC', 1.5)).toThrow(/got 1.5/);
  });
});
