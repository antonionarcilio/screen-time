import { fakeBrowser } from 'wxt/testing/fake-browser';
import { applyLanguageOverride, translate } from './translate';

describe('translate', () => {
  it('names the missing key when the browser has no message for it', () => {
    fakeBrowser.i18n.getMessage = (() => '') as never;
    expect(() => translate('noSuchKey')).toThrow('"noSuchKey"');
  });
});

describe('language override', () => {
  it('answers from the chosen bundled language instead of the browser one', () => {
    fakeBrowser.i18n.getMessage = (() => 'from the browser') as never;
    applyLanguageOverride('pt_BR');
    expect(translate('popupTitle')).toBe('Hoje');
    applyLanguageOverride('en');
    expect(translate('popupTitle')).toBe('Today');
  });

  it('fills substitutions the way the browser would', () => {
    applyLanguageOverride('en');
    expect(translate('monitoredSitesEditAction', ['Facebook'])).toBe('Edit Facebook');
  });

  it('goes back to the browser language with "browser"', () => {
    applyLanguageOverride('pt_BR');
    fakeBrowser.i18n.getMessage = (() => 'from the browser') as never;
    applyLanguageOverride('browser');
    expect(translate('popupTitle')).toBe('from the browser');
  });

  it('falls back to the browser for a key the chosen catalog lacks', () => {
    applyLanguageOverride('en');
    fakeBrowser.i18n.getMessage = (() => 'from the browser') as never;
    expect(translate('keyOnlyTheBrowserKnows')).toBe('from the browser');
  });

  it('rejects an unknown language naming the value and the accepted ones', () => {
    expect(() => applyLanguageOverride('fr')).toThrow(
      'Invalid language: got "fr", expected "browser", "en" or "pt_BR"',
    );
  });
});
