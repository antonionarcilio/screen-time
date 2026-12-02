/**
 * jsdom has no `matchMedia`, which shadcn's `useIsMobile` calls on mount. The stub never matches
 * and never fires `change`; `useIsMobile` decides from `window.innerWidth`, so a test picks the
 * mobile layout by setting that width.
 *
 * @example stubMatchMedia()
 */
export function stubMatchMedia(): void {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}
