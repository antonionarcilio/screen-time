import { isValidHostname, normalizeHostname } from './hostname';

describe('normalizeHostname', () => {
  it.each([
    ['Facebook.COM', 'facebook.com'],
    ['www.facebook.com', 'facebook.com'],
    ['WWW.Facebook.com', 'facebook.com'],
    ['  m.facebook.com  ', 'm.facebook.com'],
  ])('turns %s into %s', (raw, expected) => {
    expect(normalizeHostname(raw)).toBe(expected);
  });

  it('removes only a leading www, not one inside the name', () => {
    expect(normalizeHostname('awww.example.com')).toBe('awww.example.com');
    expect(normalizeHostname('shop.www.example.com')).toBe('shop.www.example.com');
  });
});

describe('isValidHostname', () => {
  it.each(['facebook.com', 'm.facebook.com', 'my-site.co.uk', 'a1.b2'])(
    'accepts %s',
    (hostname) => {
      expect(isValidHostname(hostname)).toBe(true);
    },
  );

  it.each([
    '',
    'com',
    'https://facebook.com',
    'facebook.com/path',
    'face book.com',
    'host:8080',
    '-a.com',
    'a..com',
    'a.com.',
  ])('rejects %j', (hostname) => {
    expect(isValidHostname(hostname)).toBe(false);
  });
});
