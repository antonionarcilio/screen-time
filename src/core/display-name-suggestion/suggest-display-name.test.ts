import { displayNameSchema } from '@/schemas/monitoring-rule';
import { isValidHostname } from '../monitoring-rules/hostname';
import { KNOWN_SITE_NAMES } from './known-site-names';
import { isKnownSite, suggestDisplayName } from './suggest-display-name';

describe('suggestDisplayName dictionary', () => {
  it.each([
    ['x.com', 'X'],
    ['twitter.com', 'X'],
    ['youtube.com', 'YouTube'],
    ['youtu.be', 'YouTube'],
    ['linkedin.com', 'LinkedIn'],
    ['YOUTUBE.COM', 'YouTube'],
  ])('names %s as %s', (hostname, expected) => {
    expect(suggestDisplayName(hostname)).toBe(expected);
  });

  it.each(['www.reddit.com', 'm.reddit.com', 'old.reddit.com'])('%s is Reddit', (hostname) => {
    expect(suggestDisplayName(hostname)).toBe('Reddit');
  });

  it('gives the main site name to mobile and www variants', () => {
    expect(suggestDisplayName('m.facebook.com')).toBe(suggestDisplayName('facebook.com'));
    expect(suggestDisplayName('mobile.twitter.com')).toBe('X');
  });

  it('prefers a more specific entry over its parent domain', () => {
    expect(suggestDisplayName('mail.google.com')).toBe('Gmail');
    expect(suggestDisplayName('www.google.com')).toBe('Google');
  });

  it('keeps about one hundred sites with valid names', () => {
    expect(Object.keys(KNOWN_SITE_NAMES).length).toBeGreaterThanOrEqual(100);
    for (const name of Object.values(KNOWN_SITE_NAMES)) {
      expect(displayNameSchema.safeParse(name).success).toBe(true);
    }
  });
});

describe('suggestDisplayName generic rule', () => {
  it.each([
    ['example.com', 'Example'],
    ['www.example.com', 'Example'],
    ['m.example.com', 'Example'],
    ['mobile.example.com', 'Example'],
    ['blog.example.com', 'Example'],
    ['example.com.br', 'Example'],
    ['www.example.co.uk', 'Example'],
    ['example.org', 'Example'],
    ['example.io', 'Example'],
    ['example.museum', 'Example'],
    ['some-shop.com.br', 'Some Shop'],
    ['site24.com', 'Site24'],
  ])('derives %s as %s', (hostname, expected) => {
    expect(suggestDisplayName(hostname)).toBe(expected);
  });

  it('keeps a lone label and never strips the whole name', () => {
    expect(suggestDisplayName('localhost')).toBe('Localhost');
    expect(suggestDisplayName('com.br')).toBe('Com');
  });

  it('returns an empty string only for input with no label', () => {
    expect(suggestDisplayName('')).toBe('');
    expect(suggestDisplayName('  ')).toBe('');
    expect(suggestDisplayName('...')).toBe('');
  });
});

describe('suggestDisplayName limits', () => {
  it('never exceeds 80 characters and still validates', () => {
    const name = suggestDisplayName(`${'a'.repeat(200)}.com`);
    expect(name).toHaveLength(80);
    expect(displayNameSchema.safeParse(name).success).toBe(true);
  });

  it('passes validation for every valid hostname sampled', () => {
    const samples = ['a.co', '1.2.example.net', 'xn--nxasmq6b.com', 'my--odd.site', 'e-.io'];
    for (const hostname of samples.filter(isValidHostname)) {
      const name = suggestDisplayName(hostname);
      expect(displayNameSchema.safeParse(name).success, hostname).toBe(true);
    }
  });
});

describe('isKnownSite', () => {
  it('is true for dictionary sites and their subdomains', () => {
    expect(isKnownSite('youtube.com')).toBe(true);
    expect(isKnownSite('m.YouTube.com')).toBe(true);
  });

  it('is false for unknown hostnames', () => {
    expect(isKnownSite('some-shop.example')).toBe(false);
  });
});
