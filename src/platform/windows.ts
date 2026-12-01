import { browser } from 'wxt/browser';

// Value of `windows.WINDOW_ID_NONE`: the browser reports it when no browser window has focus.
// Hardcoded because the Firefox build and the fake browser do not expose the constant.
const WINDOW_ID_NONE = -1;

/**
 * Subscribes to window focus changes. The id is null when focus left the browser entirely (another
 * application is in front). Returns the unsubscribe function.
 *
 * @example const stop = onWindowFocusChanged((windowId) => console.log(windowId))
 */
export function onWindowFocusChanged(
  listener: (windowId: number | null) => void | Promise<void>,
): () => void {
  const onFocusChanged = (windowId: number) =>
    listener(windowId === WINDOW_ID_NONE ? null : windowId);
  browser.windows.onFocusChanged.addListener(onFocusChanged);
  return () => browser.windows.onFocusChanged.removeListener(onFocusChanged);
}

/** The window that has focus right now, or null when no browser window is focused. */
export async function readFocusedWindowId(): Promise<number | null> {
  const windows = await browser.windows.getAll();
  return windows.find((window) => window.focused)?.id ?? null;
}
