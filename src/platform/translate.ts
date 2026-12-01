import { browser } from 'wxt/browser';
import { BUNDLED_CATALOGS, fillMessage, type MessageCatalog } from './message-catalog';

// WHY an override exists: `browser.i18n.getMessage` follows the browser UI language only and an
// extension cannot change that at runtime. To let the user pick a language in Settings, the chosen
// bundled catalog is held here and consulted first. It lives in module state (not React state) so
// `translate()` stays synchronous for every caller; the UI re-renders through PreferencesBoundary.
let overrideCatalog: MessageCatalog | null = null;

/**
 * Makes `translate` answer from a bundled language ('en' or 'pt_BR'), or from the browser again
 * with 'browser'. Any other value throws. Messages missing from the chosen catalog fall back to
 * the browser's lookup, so a half-translated locale never shows an empty string.
 *
 * @example applyLanguageOverride('pt_BR'); translate('popupTitle') // "Hoje"
 */
export function applyLanguageOverride(language: string): void {
  if (language === 'browser') {
    overrideCatalog = null;
    return;
  }
  if (language !== 'en' && language !== 'pt_BR') {
    throw new Error(
      `Invalid language: got ${JSON.stringify(language)}, expected "browser", "en" or "pt_BR"`,
    );
  }
  overrideCatalog = BUNDLED_CATALOGS[language];
}

function lookupMessage(messageName: string, substitutions: string[]): string {
  const entry = overrideCatalog?.[messageName];
  if (entry) return fillMessage(entry, substitutions);
  return browser.i18n.getMessage(messageName as never, substitutions);
}

/**
 * Looks up a UI string in `public/_locales/<language>/messages.json`: the language chosen in
 * Settings when there is one, else the browser UI language (falling back to `default_locale`).
 * Substitutions fill the message's `$1`-style placeholders, which is how a message can name a
 * value the user typed.
 *
 * @example translate('popupTitle') // "Today" in en, "Hoje" in pt_BR
 * @example translate('monitoredSitesEditAction', ['Facebook']) // "Edit Facebook"
 */
export function translate(messageName: string, substitutions: string[] = []): string {
  const message = lookupMessage(messageName, substitutions);
  if (message === '') {
    throw new Error(
      `Missing translation: got ${JSON.stringify(messageName)}, expected a key present in every public/_locales/*/messages.json`,
    );
  }
  return message;
}
