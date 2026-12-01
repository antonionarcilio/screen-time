import { browser } from 'wxt/browser';

/**
 * Looks up a UI string in `public/_locales/<language>/messages.json` (browser UI language,
 * falling back to `default_locale`). Substitutions fill the message's `$1`-style placeholders,
 * which is how a message can name a value the user typed.
 *
 * @example translate('popupTitle') // "Today" in en, "Hoje" in pt_BR
 * @example translate('monitoredSitesEditAction', ['Facebook']) // "Edit Facebook"
 */
export function translate(messageName: string, substitutions: string[] = []): string {
  const message = browser.i18n.getMessage(messageName as never, substitutions);
  if (message === '') {
    throw new Error(
      `Missing translation: got ${JSON.stringify(messageName)}, expected a key present in every public/_locales/*/messages.json`,
    );
  }
  return message;
}
