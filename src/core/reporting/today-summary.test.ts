import { localDayBounds, summarizeToday, type TodaySummaryInput } from './today-summary';

// Local-calendar timestamps keep the tests independent of the machine's time zone.
const at = (hour: number, minute = 0, dayOfMonth = 15) =>
  new Date(2026, 0, dayOfMonth, hour, minute).getTime();
const minutes = (count: number) => count * 60_000;
const facebookRule = { hostnamePattern: 'facebook.com', displayName: 'Facebook' };

function summarize(overrides: Partial<TodaySummaryInput>) {
  return summarizeToday({
    intervals: [],
    openInterval: null,
    rules: [facebookRule],
    now: at(18),
    topSiteLimit: 5,
    ...overrides,
  });
}

describe('localDayBounds', () => {
  it('spans from local midnight to the next local midnight', () => {
    expect(localDayBounds(at(13, 30))).toEqual({ start: at(0), end: at(0, 0, 16) });
  });
});

describe('summarizeToday', () => {
  it('sums intervals per hostname and ranks them with shares', () => {
    const summary = summarize({
      intervals: [
        { hostname: 'facebook.com', startedAt: at(9), endedAt: at(9, 30) },
        { hostname: 'm.facebook.com', startedAt: at(10), endedAt: at(10, 10) },
        { hostname: 'youtube.com', startedAt: at(11), endedAt: at(11, 20) },
        { hostname: 'facebook.com', startedAt: at(12), endedAt: at(12, 10) },
      ],
    });
    expect(summary.totalMilliseconds).toBe(minutes(70));
    expect(
      summary.sites.map(({ hostname, durationMilliseconds }) => [hostname, durationMilliseconds]),
    ).toEqual([
      ['facebook.com', minutes(40)],
      ['youtube.com', minutes(20)],
      ['m.facebook.com', minutes(10)],
    ]);
    expect(summary.sites[0]?.share).toBeCloseTo(40 / 70);
  });

  it('clips an interval that started yesterday and one that ends tomorrow', () => {
    const summary = summarize({
      intervals: [
        { hostname: 'facebook.com', startedAt: at(23, 30, 14), endedAt: at(0, 20) },
        { hostname: 'youtube.com', startedAt: at(23, 50), endedAt: at(0, 30, 16) },
      ],
      now: at(23, 55),
    });
    expect(summary.sites.map((site) => [site.hostname, site.durationMilliseconds])).toEqual([
      ['facebook.com', minutes(20)],
      ['youtube.com', minutes(10)],
    ]);
  });

  it('ignores intervals entirely outside today', () => {
    const summary = summarize({
      intervals: [{ hostname: 'facebook.com', startedAt: at(9, 0, 14), endedAt: at(10, 0, 14) }],
    });
    expect(summary).toEqual({ totalMilliseconds: 0, sites: [] });
  });

  it('includes the interval in progress up to now, merged with stored time of the same site', () => {
    const summary = summarize({
      intervals: [{ hostname: 'facebook.com', startedAt: at(9), endedAt: at(9, 10) }],
      openInterval: { hostname: 'facebook.com', startedAt: at(17, 45) },
    });
    expect(summary.totalMilliseconds).toBe(minutes(25));
  });

  it('counts only the part of an open interval that began before midnight', () => {
    const summary = summarize({
      openInterval: { hostname: 'facebook.com', startedAt: at(23, 40, 14) },
      now: at(0, 15),
    });
    expect(summary.totalMilliseconds).toBe(minutes(15));
  });

  it('shows the raw hostname when no rule matches (removed rule)', () => {
    const summary = summarize({
      intervals: [{ hostname: 'youtube.com', startedAt: at(9), endedAt: at(9, 5) }],
    });
    expect(summary.sites[0]?.displayName).toBe('youtube.com');
  });

  it('resolves the display name from the matching rule, subdomains included, even when paused', () => {
    const summary = summarize({
      intervals: [{ hostname: 'm.facebook.com', startedAt: at(9), endedAt: at(9, 5) }],
      rules: [{ ...facebookRule, displayName: 'Meta Facebook' }],
    });
    expect(summary.sites[0]?.displayName).toBe('Meta Facebook');
  });

  it('limits the list but keeps shares relative to the full total', () => {
    const summary = summarize({
      intervals: [
        { hostname: 'a.com', startedAt: at(9), endedAt: at(9, 30) },
        { hostname: 'b.com', startedAt: at(10), endedAt: at(10, 20) },
        { hostname: 'c.com', startedAt: at(11), endedAt: at(11, 10) },
      ],
      topSiteLimit: 2,
    });
    expect(summary.sites.map((site) => site.hostname)).toEqual(['a.com', 'b.com']);
    expect(summary.sites[0]?.share).toBeCloseTo(30 / 60);
  });

  it('rejects a non-integer clock reading naming the value', () => {
    expect(() => summarize({ now: 1.5 })).toThrow(/got 1.5, expected an integer/);
  });
});
