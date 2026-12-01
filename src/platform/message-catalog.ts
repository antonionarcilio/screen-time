import englishMessages from '../../public/_locales/en/messages.json';
import portugueseMessages from '../../public/_locales/pt_BR/messages.json';

export interface CatalogMessage {
  message: string;
  placeholders?: Record<string, { content: string }>;
}

export type MessageCatalog = Record<string, CatalogMessage>;

/** The bundled locales a user can pick; the same folders `_locales/` ships to the browser. */
export const BUNDLED_CATALOGS = {
  en: englishMessages as MessageCatalog,
  pt_BR: portugueseMessages as MessageCatalog,
} as const;

/**
 * Fills a message the way `browser.i18n.getMessage` does: named placeholders (`$NAME$`) become
 * their `content`, and `$1`..`$9` inside that content become the substitutions.
 *
 * @example fillMessage({ message: 'Edit $SITE$', placeholders: { site: { content: '$1' } } }, ['Facebook'])
 */
export function fillMessage(entry: CatalogMessage, substitutions: string[]): string {
  const named = Object.entries(entry.placeholders ?? {}).reduce(
    (text, [name, { content }]) => text.replaceAll(`$${name.toUpperCase()}$`, content),
    entry.message,
  );
  return named.replace(
    /\$(\d)/g,
    (_match, position: string) => substitutions[Number(position) - 1] ?? '',
  );
}
