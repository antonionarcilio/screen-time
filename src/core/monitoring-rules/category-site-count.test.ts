import { countSitesPerCategory } from './category-site-count';

describe('countSitesPerCategory', () => {
  it('counts the rules of each category and ignores uncategorized ones', () => {
    const counts = countSitesPerCategory([
      { categoryId: 'work' },
      { categoryId: 'work' },
      { categoryId: 'video' },
      {},
    ]);
    expect(counts.get('work')).toBe(2);
    expect(counts.get('video')).toBe(1);
    expect(counts.size).toBe(2);
  });

  it('returns an empty map when there are no rules', () => {
    expect(countSitesPerCategory([]).size).toBe(0);
  });
});
