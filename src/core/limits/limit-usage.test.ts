import { limitsOfTarget } from './limit-targets';
import {
  exhaustionInstantToday,
  isLimitExhausted,
  limitDayBounds,
  usageTodayForLimit,
} from './limit-usage';

const HOUR = 3_600_000;
const noon = Date.UTC(2026, 0, 15, 12);
const rules = [
  { id: 'facebook', hostnamePattern: 'facebook.com', categoryId: 'social' },
  { id: 'reddit', hostnamePattern: 'reddit.com', categoryId: 'ghost-category' },
];

function usage(overrides: Partial<Parameters<typeof usageTodayForLimit>[0]>) {
  return usageTodayForLimit({
    limit: { target: { kind: 'rule', id: 'facebook' } },
    rules,
    categoryIds: ['social'],
    intervals: [],
    openInterval: null,
    now: noon,
    timeZone: 'UTC',
    ...overrides,
  });
}

describe('limitDayBounds', () => {
  it('spans 23 hours on a spring-forward day', () => {
    const now = Date.UTC(2026, 2, 8, 18); // 14:00 in New York, after the 2:00 jump
    const { start, end } = limitDayBounds(now, 'America/New_York');

    expect(end - start).toBe(23 * HOUR);
    expect(start).toBe(Date.UTC(2026, 2, 8, 5));
  });
});

describe('usageTodayForLimit', () => {
  it('counts the open interval until now and clips intervals to the day', () => {
    const intervals = [
      { hostname: 'facebook.com', startedAt: noon - 14 * HOUR, endedAt: noon - 11 * HOUR },
    ];
    const openInterval = { hostname: 'm.facebook.com', startedAt: noon - HOUR };

    expect(usage({ intervals, openInterval })).toBe(HOUR + HOUR);
  });

  it('counts a disabled rule history like the reports do', () => {
    const intervals = [{ hostname: 'facebook.com', startedAt: noon - HOUR, endedAt: noon }];

    expect(usage({ intervals, rules: [{ ...rules[0], enabled: false } as never] })).toBe(HOUR);
  });

  it('gives the time to the most specific rule only', () => {
    const intervals = [{ hostname: 'm.facebook.com', startedAt: noon - HOUR, endedAt: noon }];
    const nested = [...rules, { id: 'mobile', hostnamePattern: 'm.facebook.com' }];

    expect(usage({ intervals, rules: nested })).toBe(0);
  });

  it('ignores a category that no longer exists', () => {
    const intervals = [{ hostname: 'reddit.com', startedAt: noon - HOUR, endedAt: noon }];

    expect(
      usage({ limit: { target: { kind: 'category', id: 'ghost-category' } }, intervals }),
    ).toBe(0);
  });
});

describe('isLimitExhausted', () => {
  it('is exhausted at the allowance, and never while paused', () => {
    const limit = { allowanceMinutes: 60, enabled: true };

    expect(isLimitExhausted(limit, HOUR - 1)).toBe(false);
    expect(isLimitExhausted(limit, HOUR)).toBe(true);
    expect(isLimitExhausted({ ...limit, enabled: false }, 2 * HOUR)).toBe(false);
  });
});

describe('limitsOfTarget', () => {
  it('finds the limits of one target only', () => {
    const limits = [
      { id: '1', target: { kind: 'rule' as const, id: 'a' } },
      { id: '2', target: { kind: 'category' as const, id: 'a' } },
    ];

    expect(limitsOfTarget(limits, { kind: 'category', id: 'a' })).toEqual([limits[1]]);
  });
});

describe('exhaustionInstantToday', () => {
  const input = {
    limit: { target: { kind: 'category' as const, id: 'social' } },
    rules,
    categoryIds: ['social'],
    openInterval: null,
    now: noon,
    timeZone: 'UTC',
  };

  it('is the instant the running total of the target reached the allowance', () => {
    const intervals = [
      { hostname: 'facebook.com', startedAt: noon - 5 * HOUR, endedAt: noon - 4 * HOUR },
      { hostname: 'facebook.com', startedAt: noon - 3 * HOUR, endedAt: noon - HOUR },
    ];

    expect(exhaustionInstantToday({ ...input, intervals }, 2 * HOUR)).toBe(noon - 2 * HOUR);
  });

  it('counts the open interval and is null while the allowance is not reached', () => {
    const openInterval = { hostname: 'facebook.com', startedAt: noon - HOUR };

    expect(exhaustionInstantToday({ ...input, intervals: [], openInterval }, HOUR)).toBe(noon);
    expect(exhaustionInstantToday({ ...input, intervals: [], openInterval }, 2 * HOUR)).toBeNull();
  });
});
