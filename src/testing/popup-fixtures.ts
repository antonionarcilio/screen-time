import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import type { ActiveSiteDescription } from '@/core/active-site/describe-active-site';
import type { TodayOverview } from '@/core/reporting/today-overview';
import type { PopupSnapshot } from '@/ui/hooks/use-popup-snapshot';

const MINUTE = 60_000;

/** A site limit of 60 minutes with `usedMinutes` spent; the state follows the 80% threshold. */
export function sampleLimit(overrides: Partial<ActiveSiteLimit> = {}): ActiveSiteLimit {
  const usedMilliseconds = overrides.usedMilliseconds ?? 42.3 * MINUTE;
  const allowanceMilliseconds = overrides.allowanceMilliseconds ?? 60 * MINUTE;
  return {
    limitId: 'limit-youtube',
    kind: 'rule',
    targetName: 'youtube.com',
    mode: 'soft',
    baseAllowanceMinutes: allowanceMilliseconds / MINUTE,
    extraMinutes: 5,
    allowanceMilliseconds,
    usedMilliseconds,
    remainingMilliseconds: Math.max(0, allowanceMilliseconds - usedMilliseconds),
    state: 'ok',
    ...overrides,
  };
}

/** The Active site card's subject: youtube.com, monitored, in the Entertainment category. */
export function sampleSite(overrides: Partial<ActiveSiteDescription> = {}): ActiveSiteDescription {
  return {
    hostname: 'youtube.com',
    ruleId: 'rule-youtube',
    displayName: 'YouTube',
    category: { id: 'category-fun', name: 'Entertainment', color: 'amber' },
    status: 'monitored',
    limit: sampleLimit(),
    usedTodayMilliseconds: 42.3 * MINUTE,
    sessionCount: 4,
    visitCount: 3,
    currentSessionMilliseconds: 12 * MINUTE + 40_000,
    ...overrides,
  };
}

const HOURLY_MINUTES = [
  0, 0, 0, 0, 0, 0, 0, 6, 12, 22, 26, 17, 10, 30, 36, 14, 7, 24, 34, 18, 0, 0, 0, 0,
];

const TOP_SITES = [
  { hostname: 'github.com', minutes: 65, share: 0.34 },
  { hostname: 'docs.google.com', minutes: 48, share: 0.25 },
  { hostname: 'youtube.com', minutes: 42, share: 0.22 },
].map(({ hostname, minutes, share }) => ({
  hostname,
  displayName: hostname,
  durationMilliseconds: minutes * MINUTE,
  share,
}));

export function sampleOverview(overrides: Partial<TodayOverview> = {}): TodayOverview {
  return {
    totalMilliseconds: 192 * MINUTE,
    comparison: { direction: 'down', percent: 6 },
    hourlyMilliseconds: HOURLY_MINUTES.map((minutes) => minutes * MINUTE),
    currentHour: 19,
    topSites: TOP_SITES,
    ...overrides,
  };
}

/** The three limits of the Limits tab: the current site's, a category's and a nearly spent one. */
export function sampleLimitsOfTheDay(): ActiveSiteLimit[] {
  return [
    sampleLimit({ usedMilliseconds: 42.3 * MINUTE }),
    sampleLimit({
      limitId: 'limit-social',
      kind: 'category',
      targetName: 'Social networks',
      allowanceMilliseconds: 120 * MINUTE,
      usedMilliseconds: 80 * MINUTE,
    }),
    sampleLimit({
      limitId: 'limit-reddit',
      targetName: 'reddit.com',
      allowanceMilliseconds: 30 * MINUTE,
      usedMilliseconds: 27.9 * MINUTE,
      state: 'near',
    }),
  ];
}

export function sampleSnapshot(overrides: Partial<PopupSnapshot> = {}): PopupSnapshot {
  return {
    site: sampleSite(),
    rules: [],
    overview: sampleOverview(),
    limitsOfTheDay: sampleLimitsOfTheDay(),
    ...overrides,
  };
}
