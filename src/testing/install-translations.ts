import { fakeBrowser } from 'wxt/testing/fake-browser';
import englishMessages from '../../public/_locales/en/messages.json';

interface LocaleMessage {
  message: string;
  placeholders?: Record<string, { content: string }>;
}

function fillPlaceholders(entry: LocaleMessage, substitutions: string[]): string {
  const named = Object.entries(entry.placeholders ?? {}).reduce(
    (text, [name, { content }]) => text.replaceAll(`$${name.toUpperCase()}$`, content),
    entry.message,
  );
  return named.replace(
    /\$(\d)/g,
    (_match, position: string) => substitutions[Number(position) - 1] ?? '',
  );
}

/**
 * Makes the fake browser answer `i18n.getMessage` from the real English `messages.json`, so UI
 * tests assert on the strings the user would read and fail if a key is missing.
 *
 * @example installEnglishTranslations()
 */
export function installEnglishTranslations(): void {
  const messages = englishMessages as Record<string, LocaleMessage>;
  fakeBrowser.i18n.getMessage = ((name: string, substitutions: string[] = []) => {
    const entry = messages[name];
    return entry ? fillPlaceholders(entry, substitutions) : '';
  }) as never;
}
