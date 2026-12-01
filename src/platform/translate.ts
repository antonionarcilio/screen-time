import { browser } from 'wxt/browser';

/**
 * Looks up a UI string in `public/_locales/<language>/messages.json` (browser UI language,
 * falling back to `default_locale`).
 *
 * @example translate('popupTitle') // "Today" in en, "Hoje" in pt_BR
 */
export function translate(messageName: string): string {
  const message = browser.i18n.getMessage(messageName as never);
  if (message === '') {
    throw new Error(
      `Missing translation: got ${JSON.stringify(messageName)}, expected a key present in every public/_locales/*/messages.json`,
    );
  }
  return message;
}
