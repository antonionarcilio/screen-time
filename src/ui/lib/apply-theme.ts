import type { ThemeChoice } from '@/schemas/settings';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;
}

function setDarkClass(enabled: boolean): void {
  document.documentElement.classList.toggle('dark', enabled);
}

/**
 * Puts the `dark` class (the one Tailwind's `dark:` variant and the theme tokens in globals.css
 * key on) on the page root. 'system' follows the operating system live, which is why the returned
 * function must be called before applying another theme: it stops that listening.
 *
 * @example const stop = applyTheme('system'); // later: stop(); applyTheme('dark')
 */
export function applyTheme(theme: ThemeChoice): () => void {
  if (theme !== 'system') {
    setDarkClass(theme === 'dark');
    return () => {};
  }
  setDarkClass(systemPrefersDark());
  if (typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(DARK_QUERY);
  const onSystemChange = (event: MediaQueryListEvent) => setDarkClass(event.matches);
  query.addEventListener('change', onSystemChange);
  return () => query.removeEventListener('change', onSystemChange);
}
