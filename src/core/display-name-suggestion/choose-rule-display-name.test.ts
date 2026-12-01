import { displayNameSchema } from '@/schemas/monitoring-rule';
import { chooseRuleDisplayName } from './choose-rule-display-name';

describe('chooseRuleDisplayName', () => {
  it('lets a known site beat the tab title', () => {
    expect(chooseRuleDisplayName('m.youtube.com', 'Cats - YouTube')).toBe('YouTube');
  });

  it('uses a short clean title for an unknown site, trimmed', () => {
    expect(chooseRuleDisplayName('some-shop.example', '  Some Shop - Deals ')).toBe(
      'Some Shop - Deals',
    );
  });

  it('accepts a title of exactly 80 characters', () => {
    const title = 'a'.repeat(80);
    expect(chooseRuleDisplayName('some-shop.example', title)).toBe(title);
  });

  it.each([
    ['undefined', undefined],
    ['empty', ''],
    ['blank', '   '],
    ['too long', 'a'.repeat(81)],
    ['with a scheme', 'https://some-shop.example/'],
    ['just the hostname', 'some-shop.example'],
    ['the hostname with www', 'WWW.Some-Shop.example'],
    ['a bare address with path', 'other.example.com/page?id=1'],
  ])('ignores a title that is %s and falls back to the generic name', (_label, title) => {
    expect(chooseRuleDisplayName('some-shop.example', title)).toBe('Some Shop');
  });

  it('always returns a name that passes display-name validation', () => {
    for (const title of [undefined, '', 'x'.repeat(500), 'Good title']) {
      const name = chooseRuleDisplayName('www.example.com.br', title);
      expect(displayNameSchema.safeParse(name).success).toBe(true);
    }
  });
});
