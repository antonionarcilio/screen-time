import type { ActiveSiteLimit } from './active-site-limit';
import type { ActiveSiteDescription } from './describe-active-site';
import { canEditSiteLimit, chooseSiteCardView } from './site-card-view';

const limit = (overrides: Partial<ActiveSiteLimit> = {}): ActiveSiteLimit => ({
  limitId: 'limit',
  kind: 'rule',
  targetName: 'YouTube',
  mode: 'soft',
  baseAllowanceMinutes: 60,
  extraMinutes: 5,
  allowanceMilliseconds: 3_600_000,
  usedMilliseconds: 0,
  remainingMilliseconds: 3_600_000,
  state: 'ok',
  ...overrides,
});

const site = (overrides: Partial<ActiveSiteDescription> = {}): ActiveSiteDescription => ({
  hostname: 'youtube.com',
  ruleId: 'rule-youtube',
  displayName: 'YouTube',
  category: null,
  status: 'monitored',
  limit: null,
  usedTodayMilliseconds: 0,
  sessionCount: 0,
  visitCount: 0,
  currentSessionMilliseconds: 0,
  ...overrides,
});

describe('chooseSiteCardView', () => {
  it.each([
    ['unmonitored', site({ status: 'unmonitored', ruleId: null }), false],
    ['no-limit', site(), false],
    ['within-limit', site({ limit: limit() }), false],
    ['near-limit', site({ limit: limit({ state: 'near' }) }), false],
    ['exhausted-soft', site({ limit: limit({ state: 'exhausted' }) }), false],
    ['exhausted-hard', site({ limit: limit({ state: 'exhausted', mode: 'hard' }) }), false],
  ] as const)('chooses %s', (view, description, editing) => {
    expect(chooseSiteCardView(description, editing)).toBe(view);
  });

  it('chooses editing when asked for a site that can be edited, with or without a limit', () => {
    expect(chooseSiteCardView(site(), true)).toBe('editing');
    expect(chooseSiteCardView(site({ limit: limit({ state: 'near' }) }), true)).toBe('editing');
  });

  it('never edits an unmonitored site or a category limit in the popup', () => {
    expect(chooseSiteCardView(site({ status: 'unmonitored', ruleId: null }), true)).toBe(
      'unmonitored',
    );
    const categoryLimit = site({ limit: limit({ kind: 'category' }) });
    expect(canEditSiteLimit(categoryLimit)).toBe(false);
    expect(chooseSiteCardView(categoryLimit, true)).toBe('within-limit');
  });
});
