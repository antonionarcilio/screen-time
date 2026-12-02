import {
  applicableLimits,
  decideLimitEnforcement,
  type EnforceableLimit,
} from './limit-enforcement';

const MINUTE = 60_000;
const NOON = Date.UTC(2026, 0, 15, 12);
const rules = [
  { id: 'facebook', hostnamePattern: 'facebook.com', enabled: true },
  { id: 'paused-rule', hostnamePattern: 'youtube.com', enabled: false },
];

function siteLimit(overrides: Partial<EnforceableLimit> = {}): EnforceableLimit {
  return {
    id: 'limit-1',
    target: { kind: 'rule', id: 'facebook' },
    allowanceMinutes: 60,
    enabled: true,
    ...overrides,
  };
}

function decide(usageMinutes: number, extraMinutes = 0, limit = siteLimit()) {
  const standings = [
    { limit, usageMilliseconds: usageMinutes * MINUTE, extraMinutes, exhaustedAt: NOON },
  ];
  return decideLimitEnforcement({ standings, now: NOON, timeZone: 'UTC' });
}

describe('applicableLimits', () => {
  it('finds the limit of the rule that covers the hostname, subdomains included', () => {
    const limit = siteLimit();
    expect(applicableLimits('m.facebook.com', [limit], rules, [])).toEqual([limit]);
  });

  it('ignores paused limits, limits of other sites and hostnames outside every rule', () => {
    const limits = [
      siteLimit({ enabled: false }),
      siteLimit({ id: 'other', target: { kind: 'rule', id: 'x' } }),
    ];
    expect(applicableLimits('facebook.com', limits, rules, [])).toEqual([]);
    expect(applicableLimits('example.org', [siteLimit()], rules, [])).toEqual([]);
    expect(applicableLimits('youtube.com', [siteLimit()], rules, [])).toEqual([]);
  });
});

describe('decideLimitEnforcement', () => {
  it('blocks and names the limit once the usage reaches the allowance', () => {
    expect(decide(60)).toEqual({
      action: 'block',
      limitId: 'limit-1',
      reason: 'allowance-exhausted',
      usageMilliseconds: 60 * MINUTE,
      allowanceMilliseconds: 60 * MINUTE,
    });
  });

  it('allows below the allowance and reports when it would run out', () => {
    expect(decide(45)).toEqual({ action: 'allow', exhaustsAt: NOON + 15 * MINUTE });
  });

  it('adds the extra minutes granted today to the allowance', () => {
    expect(decide(60, 5)).toEqual({ action: 'allow', exhaustsAt: NOON + 5 * MINUTE });
    expect(decide(65, 5).action).toBe('block');
  });

  it('never blocks a paused limit and schedules nothing for it', () => {
    expect(decide(500, 0, siteLimit({ enabled: false }))).toEqual({
      action: 'allow',
      exhaustsAt: null,
    });
  });

  it('reports no moment when the allowance would outlast the day', () => {
    const decision = decide(0, 0, siteLimit({ allowanceMinutes: 1440 }));
    expect(decision).toEqual({ action: 'allow', exhaustsAt: null });
  });

  it('allows when there is nothing to judge', () => {
    const decision = decideLimitEnforcement({ standings: [], now: NOON, timeZone: 'UTC' });
    expect(decision).toEqual({ action: 'allow', exhaustsAt: null });
  });
});

describe('category limits and the first-to-exhaust rule', () => {
  const categorizedRules = [
    { id: 'facebook', hostnamePattern: 'facebook.com', enabled: true, categoryId: 'social' },
    { id: 'reddit', hostnamePattern: 'reddit.com', enabled: true },
  ];
  const categoryLimit = siteLimit({
    id: 'category-limit',
    target: { kind: 'category', id: 'social' },
  });

  it('applies the limit of the category of the rule that covers the hostname', () => {
    const limits = [siteLimit(), categoryLimit];
    expect(applicableLimits('m.facebook.com', limits, categorizedRules, ['social'])).toEqual(
      limits,
    );
    expect(applicableLimits('reddit.com', [categoryLimit], categorizedRules, ['social'])).toEqual(
      [],
    );
  });

  it('ignores a category limit whose category no longer exists or that is paused', () => {
    expect(applicableLimits('facebook.com', [categoryLimit], categorizedRules, [])).toEqual([]);
    const paused = { ...categoryLimit, enabled: false };
    expect(applicableLimits('facebook.com', [paused], categorizedRules, ['social'])).toEqual([]);
  });

  function standing(limit: EnforceableLimit, exhaustedAt: number | null) {
    return { limit, usageMilliseconds: 60 * MINUTE, extraMinutes: 0, exhaustedAt };
  }

  function blockedBy(...standings: ReturnType<typeof standing>[]) {
    const decision = decideLimitEnforcement({ standings, now: NOON, timeZone: 'UTC' });
    return decision.action === 'block' ? decision.limitId : null;
  }

  it('blocks with the limit that was exhausted first, whatever the list order', () => {
    const site = standing(siteLimit(), NOON - 5 * MINUTE);
    const category = standing(categoryLimit, NOON - 10 * MINUTE);
    expect(blockedBy(site, category)).toBe('category-limit');
    expect(blockedBy(category, site)).toBe('category-limit');
    expect(blockedBy(standing(siteLimit(), NOON - 20 * MINUTE), category)).toBe('limit-1');
  });

  it('breaks a tie in favour of the site limit', () => {
    const site = standing(siteLimit(), NOON - MINUTE);
    const category = standing(categoryLimit, NOON - MINUTE);
    expect(blockedBy(category, site)).toBe('limit-1');
  });

  it('skips a limit that is not exhausted yet', () => {
    const unfinished = { ...standing(siteLimit(), null), usageMilliseconds: 30 * MINUTE };
    expect(blockedBy(unfinished, standing(categoryLimit, NOON - MINUTE))).toBe('category-limit');
  });
});
