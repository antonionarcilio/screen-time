import { findMatchingRule } from '../monitoring-rules/matching';
import { usageTodayForLimit } from '../limits/limit-usage';
import type { UsageInterval, UsageOpenInterval, UsageRule } from '../limits/limit-usage';
import {
  findFirstToExhaustLimit,
  type ActiveSiteLimit,
  type ActiveSiteLimitSource,
} from './active-site-limit';
import type { OverrideRecord } from '../limits/limit-overrides';
import { summarizeSiteActivity } from '../reporting/site-activity';

export interface ActiveSiteRule extends UsageRule {
  displayName: string;
  enabled: boolean;
}

export interface ActiveSiteCategory {
  id: string;
  name: string;
  color: string;
}

export interface ActiveSiteInput {
  /** Normalized hostname of the focused tab, already reduced from its address. */
  hostname: string;
  rules: readonly ActiveSiteRule[];
  categories: readonly ActiveSiteCategory[];
  limits: readonly ActiveSiteLimitSource[];
  overrides: readonly OverrideRecord[];
  intervals: readonly UsageInterval[];
  openInterval: UsageOpenInterval | null;
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  /** IANA time zone whose midnights bound the day, such as "America/Sao_Paulo". */
  timeZone: string;
}

export interface ActiveSiteDescription {
  hostname: string;
  /** Id of the Monitoring rule that covers the site (paused ones too), or null when none does. */
  ruleId: string | null;
  displayName: string;
  category: ActiveSiteCategory | null;
  status: 'monitored' | 'unmonitored';
  limit: ActiveSiteLimit | null;
  usedTodayMilliseconds: number;
  sessionCount: number;
  visitCount: number;
  currentSessionMilliseconds: number;
}

// Paused rules still name their history (like the reports and the limit usage).
function findNamingRule(input: ActiveSiteInput): ActiveSiteRule | undefined {
  return findMatchingRule(
    input.rules.map((rule) => ({ ...rule, enabled: true })),
    input.hostname,
  );
}

function findCategory(rule: ActiveSiteRule | undefined, input: ActiveSiteInput) {
  if (rule?.categoryId === undefined) return null;
  return input.categories.find((category) => category.id === rule.categoryId) ?? null;
}

function ownedBy(rule: ActiveSiteRule | undefined, input: ActiveSiteInput) {
  return (span: { hostname: string }): boolean =>
    rule !== undefined && findNamingRule({ ...input, hostname: span.hostname })?.id === rule.id;
}

function usedToday(rule: ActiveSiteRule | undefined, input: ActiveSiteInput): number {
  if (rule === undefined) return 0;
  const limit = { target: { kind: 'rule', id: rule.id } } as const;
  return usageTodayForLimit({ ...input, limit, categoryIds: [] });
}

/**
 * Everything the popup's Active site card shows about the site of the focused tab, today: name,
 * category, whether it is monitored, its First-to-exhaust limit, the time used and the sessions
 * and visits. Rules, categories and limits are resolved here, at query time. Never reads the
 * clock, storage or any browser API.
 *
 * @example describeActiveSite({ hostname: 'facebook.com', rules, categories, limits, overrides, intervals, openInterval: null, now, timeZone: 'UTC' })
 */
export function describeActiveSite(input: ActiveSiteInput): ActiveSiteDescription {
  const rule = findNamingRule(input);
  const owned = ownedBy(rule, input);
  const intervals = input.intervals.filter(owned);
  const openInterval =
    input.openInterval !== null && owned(input.openInterval) ? input.openInterval : null;
  return {
    hostname: input.hostname,
    ruleId: rule?.id ?? null,
    displayName: rule?.displayName ?? input.hostname,
    category: findCategory(rule, input),
    status:
      findMatchingRule(input.rules, input.hostname) === undefined ? 'unmonitored' : 'monitored',
    limit: findFirstToExhaustLimit(input),
    usedTodayMilliseconds: usedToday(rule, input),
    ...summarizeSiteActivity({ ...input, intervals, openInterval }),
  };
}
