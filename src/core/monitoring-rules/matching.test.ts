import { findMatchingRule, hostnameMatchesPattern } from './matching';

describe('hostnameMatchesPattern', () => {
  it('matches the exact hostname and its subdomains', () => {
    expect(hostnameMatchesPattern('facebook.com', 'facebook.com')).toBe(true);
    expect(hostnameMatchesPattern('m.facebook.com', 'facebook.com')).toBe(true);
    expect(hostnameMatchesPattern('www.facebook.com', 'facebook.com')).toBe(true);
    expect(hostnameMatchesPattern('a.b.facebook.com', 'facebook.com')).toBe(true);
  });

  it('ignores case in the observed hostname', () => {
    expect(hostnameMatchesPattern('M.Facebook.COM', 'facebook.com')).toBe(true);
  });

  it('never matches a lookalike that merely ends with the pattern', () => {
    expect(hostnameMatchesPattern('notfacebook.com', 'facebook.com')).toBe(false);
    expect(hostnameMatchesPattern('facebook.com.evil.io', 'facebook.com')).toBe(false);
    expect(hostnameMatchesPattern('facebook.co', 'facebook.com')).toBe(false);
  });
});

describe('findMatchingRule', () => {
  const rule = (hostnamePattern: string, enabled = true) => ({ hostnamePattern, enabled });

  it('returns undefined when no rule covers the hostname', () => {
    expect(findMatchingRule([rule('facebook.com')], 'notfacebook.com')).toBeUndefined();
    expect(findMatchingRule([], 'facebook.com')).toBeUndefined();
  });

  it('ignores disabled rules', () => {
    expect(findMatchingRule([rule('facebook.com', false)], 'm.facebook.com')).toBeUndefined();
  });

  it('prefers the most specific rule regardless of list order', () => {
    const general = rule('facebook.com');
    const specific = rule('m.facebook.com');
    expect(findMatchingRule([general, specific], 'm.facebook.com')).toBe(specific);
    expect(findMatchingRule([specific, general], 'm.facebook.com')).toBe(specific);
    expect(findMatchingRule([specific, general], 'www.facebook.com')).toBe(general);
  });
});
