/**
 * jsdom has no ResizeObserver, which Recharts' responsive container needs to mount. The stub never
 * reports a size, so charts render their container but no bars: tests assert on the container and
 * on the table that carries the same numbers.
 */
export function stubResizeObserver(): void {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}
