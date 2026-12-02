import { findRulesCoveredByExclusion } from './exclusion-conflicts';

const rules = [
  { hostnamePattern: 'facebook.com' },
  { hostnamePattern: 'm.facebook.com' },
  { hostnamePattern: 'notfacebook.com' },
];

describe('findRulesCoveredByExclusion', () => {
  it('finds the rule with the same pattern and the rules of its subdomains', () => {
    expect(findRulesCoveredByExclusion(rules, 'facebook.com')).toEqual([
      { hostnamePattern: 'facebook.com' },
      { hostnamePattern: 'm.facebook.com' },
    ]);
  });

  it('does not treat a parent rule as a conflict', () => {
    expect(findRulesCoveredByExclusion(rules, 'login.facebook.com')).toEqual([]);
  });

  it('respects the label boundary', () => {
    expect(findRulesCoveredByExclusion(rules, 'book.com')).toEqual([]);
  });
});
