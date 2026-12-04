import { filterMonitoredSites } from './site-filter';

const rules = [
  { hostnamePattern: 'facebook.com', displayName: 'Facebook', categoryId: 'social' },
  { hostnamePattern: 'github.com', displayName: 'GitHub', categoryId: 'work' },
  { hostnamePattern: 'orphan.com', displayName: 'Orphan', categoryId: 'deleted-category' },
  { hostnamePattern: 'plain.com', displayName: 'Plain' },
];
const knownCategoryIds = ['social', 'work'];

const hostnamesOf = (found: readonly { hostnamePattern: string }[]) =>
  found.map((rule) => rule.hostnamePattern);

describe('filterMonitoredSites', () => {
  it('returns every rule for a blank search and the "all" category', () => {
    const found = filterMonitoredSites(rules, knownCategoryIds, { query: '  ', category: 'all' });
    expect(hostnamesOf(found)).toHaveLength(4);
  });

  it('searches the hostname and the display name, ignoring case and spaces around', () => {
    const byName = filterMonitoredSites(rules, knownCategoryIds, {
      query: ' GITHUB ',
      category: 'all',
    });
    const byHostname = filterMonitoredSites(rules, knownCategoryIds, {
      query: 'face',
      category: 'all',
    });
    expect(hostnamesOf(byName)).toEqual(['github.com']);
    expect(hostnamesOf(byHostname)).toEqual(['facebook.com']);
  });

  it('filters by one category id', () => {
    const found = filterMonitoredSites(rules, knownCategoryIds, { query: '', category: 'work' });
    expect(hostnamesOf(found)).toEqual(['github.com']);
  });

  it('treats a rule with a deleted category as uncategorized', () => {
    const found = filterMonitoredSites(rules, knownCategoryIds, {
      query: '',
      category: 'uncategorized',
    });
    expect(hostnamesOf(found)).toEqual(['orphan.com', 'plain.com']);
  });

  it('combines the search and the category', () => {
    const found = filterMonitoredSites(rules, knownCategoryIds, {
      query: 'git',
      category: 'social',
    });
    expect(found).toEqual([]);
  });
});
