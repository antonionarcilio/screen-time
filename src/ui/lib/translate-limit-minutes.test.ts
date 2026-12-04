import { installEnglishTranslations } from '@/testing/install-translations';
import { translateLimitMinutes } from './translate-limit-minutes';

describe('translateLimitMinutes', () => {
  beforeEach(installEnglishTranslations);

  it('spells minutes under an hour with a space before the unit', () => {
    expect(translateLimitMinutes(45)).toBe('45 min');
    expect(translateLimitMinutes(5)).toBe('5 min');
  });

  it('joins hours and minutes from an hour up', () => {
    expect(translateLimitMinutes(90)).toBe('1h 30min');
    expect(translateLimitMinutes(120)).toBe('2h');
    expect(translateLimitMinutes(60)).toBe('1h');
  });
});
