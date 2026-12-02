import { useSyncExternalStore } from 'react';

const MOBILE_BREAKPOINT = 768;

function subscribeToViewportChanges(onChange: () => void): () => void {
  const mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
}

function readIsMobile(): boolean {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

/**
 * True below the `md` breakpoint (768px). Adapted from shadcn's generated hook to
 * `useSyncExternalStore`, which the project's React lint rules require instead of setState in an
 * effect.
 *
 * @example const isMobile = useIsMobile()
 */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribeToViewportChanges, readIsMobile, () => false);
}
