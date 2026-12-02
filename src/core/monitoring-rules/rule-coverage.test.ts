import { findCoveringRule } from './rule-coverage';

const rules = [
  { hostnamePattern: 'reddit.com', enabled: false },
  { hostnamePattern: 'old.reddit.com', enabled: true },
];

describe('findCoveringRule', () => {
  it('covers the site and its subdomains even when the rule is paused', () => {
    expect(findCoveringRule(rules, 'reddit.com')).toBe(rules[0]);
    expect(findCoveringRule(rules, 'WWW.reddit.com')).toBe(rules[0]);
  });

  it('prefers the most specific pattern', () => {
    expect(findCoveringRule(rules, 'old.reddit.com')).toBe(rules[1]);
  });

  it('does not cover a lookalike or an unrelated site', () => {
    expect(findCoveringRule(rules, 'notreddit.com')).toBeUndefined();
    expect(findCoveringRule(rules, 'example.com')).toBeUndefined();
  });
});
