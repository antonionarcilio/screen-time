import { resolveReturnAddress } from './return-address';

describe('resolveReturnAddress', () => {
  it('accepts http and https addresses', () => {
    expect(resolveReturnAddress('https://facebook.com/home?x=1', 'facebook.com')).toBe(
      'https://facebook.com/home?x=1',
    );
    expect(resolveReturnAddress('http://facebook.com/a', 'facebook.com')).toBe(
      'http://facebook.com/a',
    );
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'chrome-extension://abc/page.html',
    'file:///etc/passwd',
    'ftp://facebook.com/',
    'not an address',
    '',
  ])('falls back to the home page for %s', (address) => {
    expect(resolveReturnAddress(address, 'facebook.com')).toBe('https://facebook.com/');
  });

  it('falls back to the home page when there is no address', () => {
    expect(resolveReturnAddress(null, 'facebook.com')).toBe('https://facebook.com/');
  });

  it('has nowhere to go without an address and without a site', () => {
    expect(resolveReturnAddress(null, null)).toBeNull();
  });
});
