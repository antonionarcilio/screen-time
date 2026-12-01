import {
  applicableSiteLimits,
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
  const standings = [{ limit, usageMilliseconds: usageMinutes * MINUTE, extraMinutes }];
  return decideLimitEnforcement({ standings, now: NOON, timeZone: 'UTC' });
}

describe('applicableSiteLimits', () => {
  it('finds the limit of the rule that covers the hostname, subdomains included', () => {
    const limit = siteLimit();
    expect(applicableSiteLimits('m.facebook.com', [limit], rules)).toEqual([limit]);
  });

  it('ignores paused limits, limits of other sites and hostnames outside every rule', () => {
    const limits = [
      siteLimit({ enabled: false }),
      siteLimit({ id: 'other', target: { kind: 'rule', id: 'x' } }),
    ];
    expect(applicableSiteLimits('facebook.com', limits, rules)).toEqual([]);
    expect(applicableSiteLimits('example.org', [siteLimit()], rules)).toEqual([]);
    expect(applicableSiteLimits('youtube.com', [siteLimit()], rules)).toEqual([]);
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
