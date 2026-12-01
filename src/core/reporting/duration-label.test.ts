import { formatDurationLabel } from './duration-label';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe('formatDurationLabel', () => {
  it.each([
    [0, '0m'],
    [20_000, '<1m'],
    [5 * MINUTE, '5m'],
    [HOUR, '1h'],
    [HOUR + 30 * MINUTE, '1h 30m'],
    [59.6 * MINUTE, '1h'],
    [26 * HOUR + 5 * MINUTE, '26h 5m'],
  ])('shows %i milliseconds as %s', (milliseconds, label) => {
    expect(formatDurationLabel(milliseconds)).toBe(label);
  });

  it('rejects a negative duration naming the value', () => {
    expect(() => formatDurationLabel(-5)).toThrow(/got -5, expected a finite number/);
  });
});
