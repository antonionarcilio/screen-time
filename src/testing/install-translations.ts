import { fakeBrowser } from 'wxt/testing/fake-browser';
import { applyLanguageOverride } from '@/platform/translate';
import { BUNDLED_CATALOGS, fillMessage } from '@/platform/message-catalog';

/**
 * Makes the fake browser answer `i18n.getMessage` from the real English `messages.json`, so UI
 * tests assert on the strings the user would read and fail if a key is missing. Also clears any
 * language override left by an earlier test.
 *
 * @example installEnglishTranslations()
 */
export function installEnglishTranslations(): void {
  applyLanguageOverride('browser');
  fakeBrowser.i18n.getMessage = ((name: string, substitutions: string[] = []) => {
    const entry = BUNDLED_CATALOGS.en[name];
    return entry ? fillMessage(entry, substitutions) : '';
  }) as never;
}
