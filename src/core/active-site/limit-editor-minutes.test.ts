import type { ActiveSiteDescription } from './describe-active-site';
import { initialEditorMinutes, remainingWithMinutes } from './limit-editor-minutes';

const MINUTE = 60_000;

const site = (limit: ActiveSiteDescription['limit']): ActiveSiteDescription => ({
  hostname: 'youtube.com',
  ruleId: 'rule-youtube',
  displayName: 'YouTube',
  category: null,
  status: 'monitored',
  limit,
  usedTodayMilliseconds: 42 * MINUTE,
  sessionCount: 1,
  visitCount: 1,
  currentSessionMilliseconds: 0,
});

const limit = {
  limitId: 'limit',
  kind: 'rule',
  targetName: 'YouTube',
  mode: 'soft',
  baseAllowanceMinutes: 60,
  extraMinutes: 5,
  allowanceMilliseconds: 65 * MINUTE,
  usedMilliseconds: 42 * MINUTE,
  remainingMilliseconds: 23 * MINUTE,
  state: 'ok',
} as const;

describe('initialEditorMinutes', () => {
  it('starts at the limit allowance without the extra minutes of today', () => {
    expect(initialEditorMinutes(site(limit))).toBe(60);
  });

  it('starts at 30 minutes for a site without a limit', () => {
    expect(initialEditorMinutes(site(null))).toBe(30);
  });
});

describe('remainingWithMinutes', () => {
  it('keeps the extra minutes granted today on top of the chosen allowance', () => {
    expect(remainingWithMinutes(site(limit), 60)).toBe(23 * MINUTE);
    expect(remainingWithMinutes(site(limit), 90)).toBe(53 * MINUTE);
  });

  it('never goes below zero', () => {
    expect(remainingWithMinutes(site(null), 30)).toBe(0);
  });

  it('counts the whole allowance for a site without a limit', () => {
    expect(remainingWithMinutes(site(null), 60)).toBe(18 * MINUTE);
  });
});
