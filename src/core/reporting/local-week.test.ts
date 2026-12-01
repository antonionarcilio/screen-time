import { currentWeekStart, listWeekDays, weekStartOf } from './local-week';

describe('local weeks', () => {
  it('starts the week on the Sunday on or before a day', () => {
    expect(weekStartOf('2026-03-15')).toBe('2026-03-15');
    expect(weekStartOf('2026-03-18')).toBe('2026-03-15');
    expect(weekStartOf('2026-03-21')).toBe('2026-03-15');
    expect(weekStartOf('2026-03-01')).toBe('2026-03-01');
    expect(weekStartOf('2026-01-01')).toBe('2025-12-28');
  });

  it('takes today from the time zone, not from UTC', () => {
    const lateSaturdayInSaoPaulo = Date.UTC(2026, 2, 22, 1, 0); // 22:00 on Saturday 21st there
    expect(currentWeekStart(lateSaturdayInSaoPaulo, 'America/Sao_Paulo')).toBe('2026-03-15');
    expect(currentWeekStart(lateSaturdayInSaoPaulo, 'UTC')).toBe('2026-03-22');
  });

  it('lists seven days and rejects a week that does not start on Sunday', () => {
    expect(listWeekDays('2025-12-28')).toEqual([
      '2025-12-28',
      '2025-12-29',
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
    ]);
    expect(() => listWeekDays('2026-03-16')).toThrow('Invalid week start: got "2026-03-16"');
  });
});
