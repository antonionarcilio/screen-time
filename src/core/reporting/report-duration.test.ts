import {
  formatChartAxisHours,
  formatDurationWithSeconds,
  formatReportDuration,
} from './report-duration';

const units = { hour: 'h', minute: 'min', second: 's', lessThanOneMinute: '<1min' };
const minutes = (count: number) => count * 60_000;
const seconds = (count: number) => count * 1_000;

describe('formatReportDuration', () => {
  it.each([
    [0, '<1min'],
    [seconds(59), '<1min'],
    [minutes(1), '1min'],
    [minutes(52), '52min'],
    [minutes(60), '1h 00min'],
    [minutes(8 * 60), '8h 00min'],
    [minutes(6 * 60 + 25) + seconds(40), '6h 25min'],
    [minutes(34 * 60 + 8), '34h 08min'],
  ])('writes %i ms as %s', (milliseconds, expected) => {
    expect(formatReportDuration(milliseconds, units)).toBe(expected);
  });

  it('rejects a negative duration naming the value', () => {
    expect(() => formatReportDuration(-5, units)).toThrow(/got -5, expected a finite number/);
  });
});

describe('formatDurationWithSeconds', () => {
  it.each([
    [seconds(48), '48s'],
    [minutes(1) + seconds(48), '1min 48s'],
    [minutes(5), '5min'],
    [minutes(15) + seconds(13), '15min 13s'],
    [minutes(68) + seconds(30), '1h 08min'],
    [0, '0s'],
  ])('writes %i ms as %s', (milliseconds, expected) => {
    expect(formatDurationWithSeconds(milliseconds, units)).toBe(expected);
  });
});

describe('formatChartAxisHours', () => {
  it.each([
    [0, '0'],
    [minutes(30), '30min'],
    [minutes(120), '2h'],
    [minutes(90), '1h 30min'],
  ])('labels %i ms as %s', (milliseconds, expected) => {
    expect(formatChartAxisHours(milliseconds, units)).toBe(expected);
  });
});
