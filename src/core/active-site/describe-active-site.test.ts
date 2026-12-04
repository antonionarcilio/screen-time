import { describeActiveSite, type ActiveSiteInput } from './describe-active-site';

const MINUTE = 60_000;
const NOW = Date.UTC(2026, 0, 15, 18);
const at = (hour: number, minute = 0) => Date.UTC(2026, 0, 15, hour, minute);

const facebookRule = {
  id: 'rule-facebook',
  hostnamePattern: 'facebook.com',
  displayName: 'Facebook',
  enabled: true,
};

function describeWith(overrides: Partial<ActiveSiteInput> = {}) {
  return describeActiveSite({
    hostname: 'facebook.com',
    rules: [facebookRule],
    categories: [],
    limits: [],
    overrides: [],
    intervals: [],
    openInterval: null,
    now: NOW,
    timeZone: 'UTC',
    ...overrides,
  });
}

describe('describeActiveSite', () => {
  it('describes a monitored site without a limit', () => {
    const intervals = [
      { hostname: 'facebook.com', startedAt: at(9), endedAt: at(9, 30) },
      { hostname: 'm.facebook.com', startedAt: at(11), endedAt: at(11, 10) },
      { hostname: 'youtube.com', startedAt: at(12), endedAt: at(13) },
    ];

    expect(describeWith({ intervals })).toEqual({
      hostname: 'facebook.com',
      ruleId: 'rule-facebook',
      displayName: 'Facebook',
      category: null,
      status: 'monitored',
      limit: null,
      usedTodayMilliseconds: 40 * MINUTE,
      sessionCount: 2,
      visitCount: 2,
      currentSessionMilliseconds: 0,
    });
  });

  it('describes an unmonitored site with the hostname as name and no time', () => {
    const intervals = [{ hostname: 'youtube.com', startedAt: at(12), endedAt: at(13) }];

    expect(describeWith({ hostname: 'youtube.com', rules: [facebookRule], intervals })).toEqual({
      hostname: 'youtube.com',
      ruleId: null,
      displayName: 'youtube.com',
      category: null,
      status: 'unmonitored',
      limit: null,
      usedTodayMilliseconds: 0,
      sessionCount: 0,
      visitCount: 0,
      currentSessionMilliseconds: 0,
    });
  });

  it('treats a site whose only rule is paused as unmonitored but keeps its name and history', () => {
    const paused = { ...facebookRule, enabled: false };
    const intervals = [{ hostname: 'facebook.com', startedAt: at(9), endedAt: at(9, 30) }];

    expect(describeWith({ rules: [paused], intervals })).toMatchObject({
      status: 'unmonitored',
      displayName: 'Facebook',
      usedTodayMilliseconds: 30 * MINUTE,
    });
  });

  it('names the category of the rule and ignores one that no longer exists', () => {
    const categorized = { ...facebookRule, categoryId: 'social' };
    const social = { id: 'social', name: 'Social', color: '#4f46e5' };

    expect(describeWith({ rules: [categorized], categories: [social] }).category).toEqual(social);
    expect(describeWith({ rules: [categorized], categories: [] }).category).toBeNull();
  });

  it('counts the open interval of the site as the current session and in the used time', () => {
    const openInterval = { hostname: 'm.facebook.com', startedAt: at(17, 50) };

    expect(describeWith({ openInterval })).toMatchObject({
      usedTodayMilliseconds: 10 * MINUTE,
      currentSessionMilliseconds: 10 * MINUTE,
      sessionCount: 1,
    });
  });

  it('ignores an open interval that belongs to another site', () => {
    const openInterval = { hostname: 'youtube.com', startedAt: at(17, 50) };

    expect(describeWith({ openInterval })).toMatchObject({
      usedTodayMilliseconds: 0,
      currentSessionMilliseconds: 0,
    });
  });
});

const social = { id: 'social', name: 'Social', color: '#4f46e5' };
const socialFacebook = { ...facebookRule, categoryId: 'social' };
const siteLimit = {
  id: 'limit-site',
  target: { kind: 'rule', id: 'rule-facebook' },
  allowanceMinutes: 60,
  mode: 'soft',
  extraMinutes: 5,
  enabled: true,
} as const;
const categoryLimit = {
  ...siteLimit,
  id: 'limit-category',
  target: { kind: 'category', id: 'social' },
} as const;
const facebookFor = (minutes: number) => [
  { hostname: 'facebook.com', startedAt: at(9), endedAt: at(9) + minutes * MINUTE },
];

describe('describeActiveSite: first-to-exhaust limit', () => {
  it('reports the limit of the rule with what is left while under the warning threshold', () => {
    const description = describeWith({ limits: [siteLimit], intervals: facebookFor(30) });

    expect(description.limit).toEqual({
      limitId: 'limit-site',
      kind: 'rule',
      targetName: 'Facebook',
      mode: 'soft',
      baseAllowanceMinutes: 60,
      extraMinutes: 5,
      allowanceMilliseconds: 60 * MINUTE,
      usedMilliseconds: 30 * MINUTE,
      remainingMilliseconds: 30 * MINUTE,
      state: 'ok',
    });
  });

  it('is near from 80% of the allowance', () => {
    const description = describeWith({ limits: [siteLimit], intervals: facebookFor(48) });

    expect(description.limit).toMatchObject({ state: 'near', remainingMilliseconds: 12 * MINUTE });
  });

  it('is near from the chosen minutes left instead of 80%, once the limit has them', () => {
    const limits = [{ ...siteLimit, warningMinutes: 5 }];

    const before = describeWith({ limits, intervals: facebookFor(54) });
    const after = describeWith({ limits, intervals: facebookFor(55) });

    expect(before.limit).toMatchObject({ state: 'ok' });
    expect(after.limit).toMatchObject({ state: 'near', remainingMilliseconds: 5 * MINUTE });
  });

  it('is exhausted at the allowance, with nothing remaining, for soft and hard limits alike', () => {
    const soft = describeWith({ limits: [siteLimit], intervals: facebookFor(60) });
    const hard = describeWith({
      limits: [{ ...siteLimit, mode: 'hard' }],
      intervals: facebookFor(70),
    });

    expect(soft.limit).toMatchObject({
      mode: 'soft',
      state: 'exhausted',
      remainingMilliseconds: 0,
    });
    expect(hard.limit).toMatchObject({
      mode: 'hard',
      state: 'exhausted',
      usedMilliseconds: 70 * MINUTE,
      remainingMilliseconds: 0,
    });
  });

  it('adds the extra minutes granted today to the allowance and leaves the exhausted state', () => {
    const overrides = [
      { limitId: 'limit-site', day: '2026-01-15', kind: 'extra-minutes' },
    ] as const;
    const description = describeWith({
      limits: [siteLimit],
      intervals: facebookFor(60),
      overrides,
    });

    expect(description.limit).toMatchObject({
      baseAllowanceMinutes: 60,
      allowanceMilliseconds: 65 * MINUTE,
      remainingMilliseconds: 5 * MINUTE,
      state: 'near',
    });
  });

  it('ignores overrides of other days', () => {
    const overrides = [
      { limitId: 'limit-site', day: '2026-01-14', kind: 'extra-minutes' },
    ] as const;

    expect(
      describeWith({ limits: [siteLimit], intervals: facebookFor(60), overrides }).limit,
    ).toMatchObject({ allowanceMilliseconds: 60 * MINUTE, state: 'exhausted' });
  });

  it('has no limit once the user chose to ignore it for today', () => {
    const overrides = [
      { limitId: 'limit-site', day: '2026-01-15', kind: 'ignore-for-today' },
    ] as const;

    expect(describeWith({ limits: [siteLimit], overrides }).limit).toBeNull();
  });

  it('has no limit when the limit is paused or the rule is', () => {
    expect(describeWith({ limits: [{ ...siteLimit, enabled: false }] }).limit).toBeNull();
    const pausedRule = { ...facebookRule, enabled: false };
    expect(describeWith({ rules: [pausedRule], limits: [siteLimit] }).limit).toBeNull();
  });

  it('reports a category limit, named after the category, using the time of the whole category', () => {
    const youtube = {
      id: 'rule-youtube',
      hostnamePattern: 'youtube.com',
      displayName: 'YouTube',
      enabled: true,
      categoryId: 'social',
    };
    const intervals = [
      ...facebookFor(10),
      { hostname: 'youtube.com', startedAt: at(12), endedAt: at(12, 20) },
    ];

    const description = describeWith({
      rules: [socialFacebook, youtube],
      categories: [social],
      limits: [categoryLimit],
      intervals,
    });

    expect(description.limit).toMatchObject({
      limitId: 'limit-category',
      kind: 'category',
      targetName: 'Social',
      usedMilliseconds: 30 * MINUTE,
      remainingMilliseconds: 30 * MINUTE,
    });
    expect(description.usedTodayMilliseconds).toBe(10 * MINUTE);
  });

  it('picks the category limit when it will run out before the site limit', () => {
    const youtube = {
      id: 'rule-youtube',
      hostnamePattern: 'youtube.com',
      displayName: 'YouTube',
      enabled: true,
      categoryId: 'social',
    };
    const intervals = [
      ...facebookFor(10),
      { hostname: 'youtube.com', startedAt: at(12), endedAt: at(12, 40) },
    ];

    const description = describeWith({
      rules: [socialFacebook, youtube],
      categories: [social],
      limits: [siteLimit, { ...categoryLimit, allowanceMinutes: 55 }],
      intervals,
    });

    expect(description.limit).toMatchObject({
      limitId: 'limit-category',
      remainingMilliseconds: 5 * MINUTE,
      state: 'near',
    });
  });

  it('picks the site limit when it runs out first', () => {
    const description = describeWith({
      rules: [socialFacebook],
      categories: [social],
      limits: [{ ...siteLimit, allowanceMinutes: 20 }, categoryLimit],
      intervals: facebookFor(10),
    });

    expect(description.limit).toMatchObject({
      limitId: 'limit-site',
      remainingMilliseconds: 10 * MINUTE,
    });
  });

  it('picks the limit that was exhausted first when several are exhausted', () => {
    const youtube = {
      id: 'rule-youtube',
      hostnamePattern: 'youtube.com',
      displayName: 'YouTube',
      enabled: true,
      categoryId: 'social',
    };
    const intervals = [
      { hostname: 'youtube.com', startedAt: at(8), endedAt: at(8, 30) },
      ...facebookFor(40),
    ];

    const description = describeWith({
      rules: [socialFacebook, youtube],
      categories: [social],
      limits: [
        { ...siteLimit, allowanceMinutes: 30 },
        { ...categoryLimit, allowanceMinutes: 50 },
      ],
      intervals,
    });

    // The category reached 50 minutes at 09:20, the site reached its 30 at 09:30.
    expect(description.limit).toMatchObject({ limitId: 'limit-category', state: 'exhausted' });
  });

  it('breaks a tie in favour of the site limit', () => {
    const description = describeWith({
      rules: [socialFacebook],
      categories: [social],
      limits: [categoryLimit, { ...siteLimit, allowanceMinutes: 60 }],
      intervals: facebookFor(30),
    });

    expect(description.limit).toMatchObject({ limitId: 'limit-site' });
  });

  it('ignores the limit of a category that no longer exists', () => {
    const description = describeWith({
      rules: [socialFacebook],
      categories: [],
      limits: [categoryLimit],
    });

    expect(description.limit).toBeNull();
  });

  it('has no limit for an unmonitored site', () => {
    expect(describeWith({ hostname: 'youtube.com', limits: [siteLimit] }).limit).toBeNull();
  });
});
