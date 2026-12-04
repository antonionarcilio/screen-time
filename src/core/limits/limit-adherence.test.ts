import { summarizeLimitAdherence, type AdherenceInput } from './limit-adherence';

const MINUTE = 60_000;
const DAYS = ['2026-03-09', '2026-03-10', '2026-03-11'];
const START = Date.UTC(2026, 2, 9);
const DAY_LENGTH = 24 * 60 * MINUTE;

function usage(dayIndex: number, hostname: string, startMinute: number, minutes: number) {
  const startedAt = START + dayIndex * DAY_LENGTH + startMinute * MINUTE;
  return { hostname, startedAt, endedAt: startedAt + minutes * MINUTE };
}

const rules = [
  { id: 'rule-a', hostnamePattern: 'a.com', displayName: 'A', categoryId: 'category-x' },
  { id: 'rule-b', hostnamePattern: 'b.com', displayName: 'B', categoryId: 'category-x' },
  { id: 'rule-c', hostnamePattern: 'c.com', displayName: 'C' },
];

function inputWith(overrides: Partial<AdherenceInput>): AdherenceInput {
  return {
    limits: [
      {
        id: 'limit-a',
        target: { kind: 'rule', id: 'rule-a' },
        allowanceMinutes: 30,
        extraMinutes: 5,
        enabled: true,
      },
    ],
    rules,
    categories: [{ id: 'category-x', name: 'Category X' }],
    intervals: [],
    overrides: [],
    days: DAYS,
    timeZone: 'UTC',
    ...overrides,
  };
}

describe('summarizeLimitAdherence', () => {
  it('marks each day as within the limit, reached or unused', () => {
    const result = summarizeLimitAdherence(
      inputWith({ intervals: [usage(0, 'a.com', 600, 20), usage(1, 'a.com', 600, 30)] }),
    );
    expect(result.rows[0]?.dayStates).toEqual(['within', 'reached', 'unused']);
  });

  it('marks a reached day with extra minutes taken, and adds the minutes up', () => {
    const overrides = [
      { limitId: 'limit-a', day: '2026-03-10', kind: 'extra-minutes' as const },
      { limitId: 'limit-a', day: '2026-03-10', kind: 'extra-minutes' as const },
    ];
    const result = summarizeLimitAdherence(
      inputWith({ intervals: [usage(1, 'a.com', 600, 40)], overrides }),
    );
    expect(result.rows[0]?.dayStates[1]).toBe('reached-extra');
    expect(result.rows[0]?.extraMinutes).toBe(10);
    expect(result.extraMinutes).toBe(10);
  });

  it('averages the usage over every day of the window and the time the limit was reached', () => {
    const result = summarizeLimitAdherence(
      inputWith({
        intervals: [
          usage(0, 'a.com', 600, 30),
          usage(1, 'a.com', 720, 60),
          usage(2, 'a.com', 0, 3),
        ],
      }),
    );
    expect(result.rows[0]?.averageUsedMilliseconds).toBe(31 * MINUTE);
    expect(result.rows[0]?.averageReachedMinuteOfDay).toBe((630 + 750) / 2);
  });

  it('judges the current situation by the last day of the window', () => {
    const reachedToday = summarizeLimitAdherence(
      inputWith({ intervals: [usage(2, 'a.com', 600, 31)] }),
    );
    const reachedBefore = summarizeLimitAdherence(
      inputWith({ intervals: [usage(0, 'a.com', 600, 31)] }),
    );
    expect(reachedToday.rows[0]?.status).toBe('reached');
    expect(reachedBefore.rows[0]?.status).toBe('within');
  });

  it('counts a category limit over every site of the category', () => {
    const limits = [
      {
        id: 'limit-x',
        target: { kind: 'category' as const, id: 'category-x' },
        allowanceMinutes: 30,
        extraMinutes: 5,
        enabled: true,
      },
    ];
    const result = summarizeLimitAdherence(
      inputWith({
        limits,
        intervals: [usage(0, 'a.com', 600, 20), usage(0, 'b.com', 700, 20)],
      }),
    );
    expect(result.rows[0]).toMatchObject({ targetName: 'Category X', targetKind: 'category' });
    expect(result.rows[0]?.dayStates[0]).toBe('reached');
  });

  it('ignores a paused limit', () => {
    const limits = [{ ...inputWith({}).limits[0]!, enabled: false }];
    expect(summarizeLimitAdherence(inputWith({ limits })).rows).toEqual([]);
  });

  it('sums days within the limit over all limits and days', () => {
    const result = summarizeLimitAdherence(inputWith({ intervals: [usage(1, 'a.com', 600, 31)] }));
    expect(result).toMatchObject({ limitDays: 3, daysWithinLimit: 2, periodDays: 3 });
  });

  it('lists the limits that ran out for the prompt', () => {
    const result = summarizeLimitAdherence(inputWith({ intervals: [usage(1, 'a.com', 600, 31)] }));
    expect(result.exhaustions).toEqual([
      { targetName: 'A', exhaustedDays: 1, averageMinuteOfDay: 630, extraMinutes: 0 },
    ]);
  });

  it('offers the most used site that no limit covers', () => {
    const result = summarizeLimitAdherence(
      inputWith({ intervals: [usage(0, 'a.com', 0, 90), usage(0, 'c.com', 600, 30)] }),
    );
    expect(result.unlimitedSite).toEqual({ name: 'C', averageUsedMilliseconds: 10 * MINUTE });
  });

  it('has no unlimited site when every used site is covered', () => {
    const result = summarizeLimitAdherence(inputWith({ intervals: [usage(0, 'a.com', 0, 10)] }));
    expect(result.unlimitedSite).toBeNull();
  });
});
