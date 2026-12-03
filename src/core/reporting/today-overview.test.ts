import { buildTodayOverview } from './today-overview';

const MINUTE = 60_000;
const at = (day: number, hour: number, minute = 0) => Date.UTC(2026, 0, day, hour, minute);
const rules = [{ hostnamePattern: 'github.com', displayName: 'GitHub' }];

describe('buildTodayOverview', () => {
  const overview = buildTodayOverview({
    intervals: [
      { hostname: 'github.com', startedAt: at(14, 9), endedAt: at(14, 10) },
      { hostname: 'github.com', startedAt: at(15, 9), endedAt: at(15, 9, 30) },
      { hostname: 'youtube.com', startedAt: at(15, 10), endedAt: at(15, 10, 15) },
    ],
    openInterval: { hostname: 'youtube.com', startedAt: at(15, 11, 50) },
    rules,
    now: at(15, 12),
    timeZone: 'UTC',
    topSiteLimit: 3,
  });

  it('totals today with the interval in progress', () => {
    expect(overview.totalMilliseconds).toBe(55 * MINUTE);
  });

  it('ranks the sites by time with their display names', () => {
    expect(overview.topSites.map((site) => site.displayName)).toEqual(['GitHub', 'youtube.com']);
  });

  it('fills the hours and names the current one', () => {
    expect(overview.currentHour).toBe(12);
    expect(overview.hourlyMilliseconds[9]).toBe(30 * MINUTE);
    expect(overview.hourlyMilliseconds[11]).toBe(10 * MINUTE);
  });

  it('compares with yesterday at the same time of day', () => {
    expect(overview.comparison).toEqual({ direction: 'down', percent: 8 });
  });
});
