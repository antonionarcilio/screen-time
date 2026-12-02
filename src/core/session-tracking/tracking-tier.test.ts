import { classifyHostname, type TrackingTierInput } from './tracking-tier';
import { isAutomaticallySkippedHostname } from './automatic-skips';

const rules = [
  { hostnamePattern: 'facebook.com', enabled: true },
  { hostnamePattern: 'youtube.com', enabled: false },
];

function classify(hostname: string, overrides: Partial<TrackingTierInput> = {}) {
  return classifyHostname({
    hostname,
    monitoringMode: 'all',
    rules,
    excludedHostnames: [],
    ...overrides,
  });
}

// Support for the seam 1 tests: the pure decision on its own.
describe('tracking tier of a hostname', () => {
  it('is monitored when an enabled rule covers it, subdomains included', () => {
    expect(classify('facebook.com')).toBe('monitored');
    expect(classify('m.facebook.com')).toBe('monitored');
  });

  it('never observes a monitored hostname, whatever the mode', () => {
    expect(classify('facebook.com', { monitoringMode: 'allowlist' })).toBe('monitored');
  });

  it('observes an unlisted hostname only in "all" mode', () => {
    expect(classify('reddit.com')).toBe('observed');
    expect(classify('reddit.com', { monitoringMode: 'allowlist' })).toBe('ignored');
  });

  it('observes a hostname whose only rule is disabled', () => {
    expect(classify('youtube.com')).toBe('observed');
  });

  it('ignores an excluded hostname and its subdomains, even when a rule covers it', () => {
    expect(classify('bank.com', { excludedHostnames: ['bank.com'] })).toBe('ignored');
    expect(classify('www2.bank.com', { excludedHostnames: ['bank.com'] })).toBe('ignored');
    expect(classify('facebook.com', { excludedHostnames: ['facebook.com'] })).toBe('ignored');
    expect(classify('notbank.com', { excludedHostnames: ['bank.com'] })).toBe('observed');
  });

  it.each(['localhost', '192.168.1.5', '[::1]', 'router', 'x.local', 'x.internal', 'x.lan'])(
    'ignores the automatic skip %s even when a rule would cover it',
    (hostname) => {
      const covering = [{ hostnamePattern: hostname, enabled: true }];
      expect(classify(hostname, { rules: covering })).toBe('ignored');
    },
  );
});

describe('automatic skips', () => {
  it.each([
    'localhost',
    'app.localhost',
    '127.0.0.1',
    '10.0.0.1',
    '[::1]',
    '[2001:db8::1]',
    'intranet',
    'a.local',
    'a.b.internal',
    'a.lan',
    'a.home',
    'a.corp',
    'A.Corp.',
  ])('skips %s', (hostname) => {
    expect(isAutomaticallySkippedHostname(hostname)).toBe(true);
  });

  it.each(['facebook.com', 'm.example.co.uk', 'homeland.com', 'corp.example.com', 'local.dev'])(
    'does not skip %s',
    (hostname) => {
      expect(isAutomaticallySkippedHostname(hostname)).toBe(false);
    },
  );
});
