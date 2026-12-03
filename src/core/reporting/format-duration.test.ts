import {
  formatCompactClockDuration,
  formatClockAxisDuration,
  formatClockDuration,
  formatDuration,
} from './format-duration';

const units = { hour: 'h', minute: 'min', lessThanOneMinute: '<1 min' };
const minutes = (count: number) => count * 60_000;

describe('formatDuration', () => {
  it.each([
    [0, '<1 min'],
    [59_999, '<1 min'],
    [minutes(1), '1min'],
    [minutes(59), '59min'],
    [minutes(60), '1h'],
    [minutes(65) + 59_000, '1h 5min'],
    [minutes(26 * 60 + 3), '26h 3min'],
  ])('formats %i ms as %s', (milliseconds, expected) => {
    expect(formatDuration(milliseconds, units)).toBe(expected);
  });

  it('rejects a negative duration naming the value', () => {
    expect(() => formatDuration(-1, units)).toThrow(/got -1, expected a finite number/);
  });
});

describe('formatClockDuration', () => {
  it.each([
    [0, '00:00:00'],
    [999, '00:00:00'],
    [1_000, '00:00:01'],
    [59_999, '00:00:59'],
    [3_600_000, '01:00:00'],
    [3_905_000, '01:05:05'],
    [26 * 3_600_000 + minutes(5) + 9_000, '26:05:09'],
    [100 * 3_600_000, '100:00:00'],
  ])('formats %i ms as %s', (milliseconds, expected) => {
    expect(formatClockDuration(milliseconds)).toBe(expected);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])('rejects %s naming the value', (value) => {
    expect(() => formatClockDuration(value)).toThrow(
      new RegExp(`got ${value}, expected a finite number`),
    );
  });
});

describe('formatClockAxisDuration', () => {
  it.each([
    [0, '00:00'],
    [59_999, '00:00'],
    [minutes(1), '00:01'],
    [3_600_000, '01:00'],
    [3_905_000, '01:05'],
    [26 * 3_600_000 + minutes(5), '26:05'],
  ])('formats %i ms as %s', (milliseconds, expected) => {
    expect(formatClockAxisDuration(milliseconds)).toBe(expected);
  });

  it('rejects an invalid duration naming the value', () => {
    expect(() => formatClockAxisDuration(-5)).toThrow(/got -5, expected a finite number/);
  });
});

describe('formatCompactClockDuration', () => {
  it('drops the hours under one hour', () => {
    expect(formatCompactClockDuration(1_062_000)).toBe('17:42');
    expect(formatCompactClockDuration(0)).toBe('00:00');
  });

  it('shows hours without a leading zero from one hour on', () => {
    expect(formatCompactClockDuration(3_905_000)).toBe('1:05:05');
    expect(formatCompactClockDuration(37_000_000)).toBe('10:16:40');
  });
});
