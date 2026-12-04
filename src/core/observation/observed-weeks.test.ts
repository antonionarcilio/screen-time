import {
  listComparableWeekWindows,
  previousObservedDayRange,
  spanOfWindows,
} from './observed-weeks';

// 2026-03-11 is a Wednesday; its week starts on Sunday 2026-03-08.
const WEDNESDAY_NOON = Date.UTC(2026, 2, 11, 15);

describe('listComparableWeekWindows', () => {
  it('ends with this week so far and goes back a week at a time, oldest first', () => {
    expect(listComparableWeekWindows(WEDNESDAY_NOON, 'America/Sao_Paulo', 4)).toEqual([
      { firstDay: '2026-02-15', lastDay: '2026-02-18' },
      { firstDay: '2026-02-22', lastDay: '2026-02-25' },
      { firstDay: '2026-03-01', lastDay: '2026-03-04' },
      { firstDay: '2026-03-08', lastDay: '2026-03-11' },
    ]);
  });

  it('is a single day on the first day of the week, so no week is compared with a longer one', () => {
    const sunday = Date.UTC(2026, 2, 8, 15);
    expect(listComparableWeekWindows(sunday, 'UTC', 2)).toEqual([
      { firstDay: '2026-03-01', lastDay: '2026-03-01' },
      { firstDay: '2026-03-08', lastDay: '2026-03-08' },
    ]);
  });
});

describe('previousObservedDayRange', () => {
  it('has none for everything retained', () => {
    expect(previousObservedDayRange('retained', WEDNESDAY_NOON, 'UTC')).toBeUndefined();
  });

  it('is the same days of the previous week for this week', () => {
    expect(previousObservedDayRange('thisWeek', WEDNESDAY_NOON, 'UTC')).toEqual({
      firstDay: '2026-03-01',
      lastDay: '2026-03-04',
    });
  });

  it.each([
    ['last7days', { firstDay: '2026-02-26', lastDay: '2026-03-04' }],
    ['last30days', { firstDay: '2026-01-11', lastDay: '2026-02-09' }],
  ] as const)('%s is the window of the same length right before it', (period, expected) => {
    expect(previousObservedDayRange(period, WEDNESDAY_NOON, 'UTC')).toEqual(expected);
  });
});

describe('spanOfWindows', () => {
  it('runs from the first day of the oldest window to the last day of the newest', () => {
    const windows = listComparableWeekWindows(WEDNESDAY_NOON, 'UTC', 4);
    expect(spanOfWindows(windows)).toEqual({ firstDay: '2026-02-15', lastDay: '2026-03-11' });
  });

  it('rejects no windows', () => {
    expect(() => spanOfWindows([])).toThrow('expected at least one day range');
  });
});
