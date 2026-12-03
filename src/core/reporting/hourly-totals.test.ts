import { hourlyTotalsToday } from './hourly-totals';

const MINUTE = 60_000;
const at = (hour: number, minute = 0) => Date.UTC(2026, 0, 15, hour, minute);

describe('hourlyTotalsToday', () => {
  it('returns 24 buckets with the time of each local hour', () => {
    const totals = hourlyTotalsToday({
      intervals: [{ startedAt: at(9, 50), endedAt: at(10, 20) }],
      openInterval: null,
      now: at(12),
      timeZone: 'UTC',
    });
    expect(totals).toHaveLength(24);
    expect(totals[9]).toBe(10 * MINUTE);
    expect(totals[10]).toBe(20 * MINUTE);
    expect(totals[11]).toBe(0);
  });

  it('counts the open interval up to now and clips what came before midnight', () => {
    const totals = hourlyTotalsToday({
      intervals: [{ startedAt: at(0) - 30 * MINUTE, endedAt: at(0, 10) }],
      openInterval: { startedAt: at(11, 40) },
      now: at(12, 5),
      timeZone: 'UTC',
    });
    expect(totals[0]).toBe(10 * MINUTE);
    expect(totals[11]).toBe(20 * MINUTE);
    expect(totals[12]).toBe(5 * MINUTE);
  });

  it('cuts hours in the given time zone', () => {
    const totals = hourlyTotalsToday({
      intervals: [{ startedAt: at(12), endedAt: at(12, 30) }],
      openInterval: null,
      now: at(15),
      timeZone: 'America/Sao_Paulo',
    });
    expect(totals[9]).toBe(30 * MINUTE);
  });
});
