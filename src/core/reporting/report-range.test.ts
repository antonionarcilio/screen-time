import { addDays, listDays } from './local-calendar';
import { reportRangeBounds, resolveReportRange } from './report-range';
import { localDayOf, startOfLocalDay } from './time-zone-days';

const SAO_PAULO = 'America/Sao_Paulo';
// 01:00 on 2026-03-15 in Sao Paulo (UTC-3).
const MARCH_15_LOCAL_NIGHT = Date.UTC(2026, 2, 15, 4, 0);

describe('report ranges', () => {
  it.each([
    [{ kind: 'today' as const }, '2026-03-15', '2026-03-15'],
    [{ kind: 'yesterday' as const }, '2026-03-14', '2026-03-14'],
    [{ kind: 'last7Days' as const }, '2026-03-09', '2026-03-15'],
    [{ kind: 'last30Days' as const }, '2026-02-14', '2026-03-15'],
    [{ kind: 'thisMonth' as const }, '2026-03-01', '2026-03-15'],
  ])('resolves %j', (selection, firstDay, lastDay) => {
    expect(resolveReportRange(selection, MARCH_15_LOCAL_NIGHT, SAO_PAULO)).toEqual({
      firstDay,
      lastDay,
    });
  });

  it('uses the local day, not the UTC day, for "today"', () => {
    const utcAlreadyNextDay = Date.UTC(2026, 2, 16, 1, 0);
    expect(localDayOf(utcAlreadyNextDay, SAO_PAULO)).toBe('2026-03-15');
    expect(localDayOf(utcAlreadyNextDay, 'Asia/Tokyo')).toBe('2026-03-16');
  });

  it('rejects an inverted custom range naming both days', () => {
    expect(() =>
      resolveReportRange(
        { kind: 'custom', firstDay: '2026-03-10', lastDay: '2026-03-01' },
        0,
        'UTC',
      ),
    ).toThrow(/got 2026-03-10 to 2026-03-01, expected the first day on or before the last day/);
  });

  it('rejects an impossible calendar day naming the value', () => {
    expect(() =>
      resolveReportRange(
        { kind: 'custom', firstDay: '2026-02-30', lastDay: '2026-03-01' },
        0,
        'UTC',
      ),
    ).toThrow(/got "2026-02-30", expected a real calendar day/);
  });

  it('measures a 23 hour day when daylight saving starts', () => {
    const { from, to } = reportRangeBounds(
      { firstDay: '2026-03-08', lastDay: '2026-03-08' },
      'America/New_York',
    );
    expect(to - from).toBe(23 * 3_600_000);
  });

  it('finds local midnight in a half-hour offset zone', () => {
    expect(startOfLocalDay('2026-03-09', 'Asia/Kolkata')).toBe(Date.UTC(2026, 2, 8, 18, 30));
  });

  it('lists days across a month boundary', () => {
    expect(listDays('2026-02-27', '2026-03-02')).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
