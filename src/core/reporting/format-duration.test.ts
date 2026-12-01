import { formatDuration } from './format-duration';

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
