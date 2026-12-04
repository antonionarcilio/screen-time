import { isHostnameOwnedByRule } from './rule-history-ownership';

const facebook = { hostnamePattern: 'facebook.com' };

describe('isHostnameOwnedByRule', () => {
  it('owns the exact hostname and its subdomains', () => {
    expect(isHostnameOwnedByRule('facebook.com', facebook, [])).toBe(true);
    expect(isHostnameOwnedByRule('m.facebook.com', facebook, [])).toBe(true);
  });

  it('does not own other sites, even lookalikes', () => {
    expect(isHostnameOwnedByRule('notfacebook.com', facebook, [])).toBe(false);
    expect(isHostnameOwnedByRule('github.com', facebook, [])).toBe(false);
  });

  it('leaves a subdomain to another rule with a more specific pattern', () => {
    const others = [{ hostnamePattern: 'm.facebook.com' }];
    expect(isHostnameOwnedByRule('m.facebook.com', facebook, others)).toBe(false);
    expect(isHostnameOwnedByRule('x.m.facebook.com', facebook, others)).toBe(false);
    expect(isHostnameOwnedByRule('facebook.com', facebook, others)).toBe(true);
  });

  it('ignores other rules that are less specific or unrelated', () => {
    const others = [{ hostnamePattern: 'com.br' }, { hostnamePattern: 'github.com' }];
    expect(isHostnameOwnedByRule('facebook.com', facebook, others)).toBe(true);
  });
});
