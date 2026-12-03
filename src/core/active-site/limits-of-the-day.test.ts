import { listLimitsOfTheDay } from './limits-of-the-day';
import type { ActiveSiteLimitSource } from './active-site-limit';

const MINUTE = 60_000;
const NOW = Date.UTC(2026, 0, 15, 18);
const at = (hour: number, minute = 0) => Date.UTC(2026, 0, 15, hour, minute);

const rules = [
  {
    id: 'rule-youtube',
    hostnamePattern: 'youtube.com',
    displayName: 'YouTube',
    enabled: true,
    categoryId: 'category-fun',
  },
  { id: 'rule-reddit', hostnamePattern: 'reddit.com', displayName: 'Reddit', enabled: true },
];
const categories = [{ id: 'category-fun', name: 'Fun' }];

const limit = (overrides: Partial<ActiveSiteLimitSource>): ActiveSiteLimitSource => ({
  id: 'limit',
  target: { kind: 'rule', id: 'rule-youtube' },
  allowanceMinutes: 60,
  mode: 'soft',
  extraMinutes: 5,
  enabled: true,
  ...overrides,
});

function listWith(limits: ActiveSiteLimitSource[], extra = {}) {
  return listLimitsOfTheDay({
    rules,
    categories,
    limits,
    overrides: [],
    intervals: [
      { hostname: 'youtube.com', startedAt: at(9), endedAt: at(9, 40) },
      { hostname: 'reddit.com', startedAt: at(10), endedAt: at(10, 28) },
    ],
    openInterval: null,
    now: NOW,
    timeZone: 'UTC',
    ...extra,
  });
}

describe('listLimitsOfTheDay', () => {
  it('describes every enabled limit with its name, usage and remaining time', () => {
    const [youtube] = listWith([limit({ id: 'a' })]);
    expect(youtube).toMatchObject({
      limitId: 'a',
      targetName: 'YouTube',
      kind: 'rule',
      usedMilliseconds: 40 * MINUTE,
      remainingMilliseconds: 20 * MINUTE,
      state: 'ok',
    });
  });

  it('orders by the time left, soonest to run out first', () => {
    const limits = [
      limit({ id: 'youtube' }),
      limit({ id: 'reddit', target: { kind: 'rule', id: 'rule-reddit' }, allowanceMinutes: 30 }),
    ];
    expect(listWith(limits).map((entry) => entry.limitId)).toEqual(['reddit', 'youtube']);
    expect(listWith(limits)[0]?.state).toBe('near');
  });

  it('names a category limit with the category and sums its sites', () => {
    const [fun] = listWith([
      limit({ id: 'fun', target: { kind: 'category', id: 'category-fun' } }),
    ]);
    expect(fun).toMatchObject({
      kind: 'category',
      targetName: 'Fun',
      usedMilliseconds: 40 * MINUTE,
    });
  });

  it('leaves out paused limits, limits ignored today and limits of a missing target', () => {
    const limits = [
      limit({ id: 'paused', enabled: false }),
      limit({ id: 'ignored', target: { kind: 'rule', id: 'rule-reddit' } }),
      limit({ id: 'orphan', target: { kind: 'category', id: 'gone' } }),
    ];
    const overrides = [
      { limitId: 'ignored', day: '2026-01-15', kind: 'ignore-for-today' },
    ] as const;
    expect(listWith(limits, { overrides })).toEqual([]);
  });
});
