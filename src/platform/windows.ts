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

/**
 * Subscribes to window bounds changes, the only windows event that fires when a window enters or
 * leaves full screen (no permission needed). It fires on every resize too, so listeners must
 * tolerate repeats, and it can carry a stale `state` (verified in Chromium: the event reported
 * "normal" while a re-read already said "fullscreen"), so the listener gets only the id and must
 * read the state with `readWindowFullscreen`. Browsers without the event get a no-op, and the
 * one-minute heartbeat re-check is then the only way a change is noticed. Returns the unsubscribe
 * function.
 *
 * @example const stop = onWindowBoundsChanged((windowId) => console.log(windowId))
 */
export function onWindowBoundsChanged(
  listener: (windowId: number) => void | Promise<void>,
): () => void {
  const event = browser.windows.onBoundsChanged;
  if (!event) return () => undefined;
  const onBoundsChanged = (window: { id?: number }) =>
    window.id === undefined ? undefined : listener(window.id);
  event.addListener(onBoundsChanged);
  return () => event.removeListener(onBoundsChanged);
}

/** The window that has focus right now, or null when no browser window is focused. */
export async function readFocusedWindowId(): Promise<number | null> {
  const windows = await browser.windows.getAll();
  return windows.find((window) => window.focused)?.id ?? null;
}

/** Whether a window is in full screen right now; false if it was closed before it could be read. */
export async function readWindowFullscreen(windowId: number): Promise<boolean> {
  try {
    return (await browser.windows.get(windowId)).state === 'fullscreen';
  } catch {
    return false;
  }
}
