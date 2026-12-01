import { hostnameFromTrackableUrl } from './trackable-url';

describe('hostnameFromTrackableUrl', () => {
  it('keeps only the normalized hostname of http and https URLs', () => {
    expect(hostnameFromTrackableUrl('https://WWW.Facebook.com./a/b?c=d#e')).toBe('facebook.com');
    expect(hostnameFromTrackableUrl('http://m.facebook.com:8080/')).toBe('m.facebook.com');
  });

  it('returns null for other schemes, blanks and unparsable values', () => {
    for (const url of [
      'chrome://settings',
      'file:///a',
      'about:blank',
      '',
      'not a url',
      undefined,
    ]) {
      expect(hostnameFromTrackableUrl(url)).toBeNull();
    }
  });
});
