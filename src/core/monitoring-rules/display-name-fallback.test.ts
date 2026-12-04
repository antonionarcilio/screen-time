import { displayNameOrHostname } from './display-name-fallback';

describe('displayNameOrHostname', () => {
  it('keeps a typed name as it is', () => {
    expect(displayNameOrHostname('Facebook', 'facebook.com')).toBe('Facebook');
  });

  it('uses the normalized hostname when the name is empty or only spaces', () => {
    expect(displayNameOrHostname('', 'WWW.Facebook.com')).toBe('facebook.com');
    expect(displayNameOrHostname('   ', 'facebook.com')).toBe('facebook.com');
  });

  it('stays empty when there is neither a name nor a hostname, so validation can report it', () => {
    expect(displayNameOrHostname('', '  ')).toBe('');
  });
});
