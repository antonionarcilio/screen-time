import { splitSpanByLocalHour } from './hour-splitting';

const MINUTE = 60_000;
const SAO_PAULO = 'America/Sao_Paulo';
const NEW_YORK = 'America/New_York';

const summarize = (slices: { hour: number; milliseconds: number }[]) =>
  slices.map(({ hour, milliseconds }) => [hour, milliseconds / MINUTE]);

describe('splitSpanByLocalHour', () => {
  it('keeps an interval inside one hour in a single slice', () => {
    const startedAt = Date.UTC(2026, 2, 15, 12, 10); // 09:10 in Sao Paulo
    const slices = splitSpanByLocalHour({ startedAt, endedAt: startedAt + 20 * MINUTE }, SAO_PAULO);

    expect(slices).toEqual([{ day: '2026-03-15', hour: 9, milliseconds: 20 * MINUTE }]);
  });

  it('cuts at each hour boundary the interval crosses', () => {
    const startedAt = Date.UTC(2026, 2, 15, 12, 50); // 09:50
    const slices = splitSpanByLocalHour(
      { startedAt, endedAt: startedAt + 140 * MINUTE },
      SAO_PAULO,
    );

    expect(summarize(slices)).toEqual([
      [9, 10],
      [10, 60],
      [11, 60],
      [12, 10],
    ]);
  });

  it('cuts at local midnight, giving the next day hour 0', () => {
    const startedAt = Date.UTC(2026, 2, 16, 2, 30); // 23:30 on the 15th
    const slices = splitSpanByLocalHour({ startedAt, endedAt: startedAt + 60 * MINUTE }, SAO_PAULO);

    expect(slices).toEqual([
      { day: '2026-03-15', hour: 23, milliseconds: 30 * MINUTE },
      { day: '2026-03-16', hour: 0, milliseconds: 30 * MINUTE },
    ]);
  });

  it('cuts at local hours in a zone with a half hour offset', () => {
    const startedAt = Date.UTC(2026, 2, 15, 3, 40); // 09:10 in Kolkata (UTC+5:30)
    const slices = splitSpanByLocalHour(
      { startedAt, endedAt: startedAt + 60 * MINUTE },
      'Asia/Kolkata',
    );

    expect(summarize(slices)).toEqual([
      [9, 50],
      [10, 10],
    ]);
  });

  it('skips the hour that does not exist when the clocks go forward', () => {
    // 01:30 EST to 04:00 EDT on 2026-03-08: 02:xx never happens.
    const slices = splitSpanByLocalHour(
      { startedAt: Date.UTC(2026, 2, 8, 6, 30), endedAt: Date.UTC(2026, 2, 8, 8, 0) },
      NEW_YORK,
    );

    expect(summarize(slices)).toEqual([
      [1, 30],
      [3, 60],
    ]);
  });

  it('counts the repeated hour twice when the clocks go back', () => {
    // 01:30 EDT to 02:30 EST on 2026-11-01: 01:xx happens twice.
    const slices = splitSpanByLocalHour(
      { startedAt: Date.UTC(2026, 10, 1, 5, 30), endedAt: Date.UTC(2026, 10, 1, 7, 30) },
      NEW_YORK,
    );

    expect(summarize(slices)).toEqual([
      [1, 30],
      [1, 60],
      [2, 30],
    ]);
  });

  it('returns no slices for an empty span', () => {
    expect(splitSpanByLocalHour({ startedAt: 5, endedAt: 5 }, SAO_PAULO)).toEqual([]);
  });
});
