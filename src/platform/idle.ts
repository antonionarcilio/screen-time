import { browser } from 'wxt/browser';

/** What the browser reports: `idle` after the threshold without input, `locked` on a locked screen. */
export type SystemIdleState = 'active' | 'idle' | 'locked';

/**
 * Subscribes to system idle state changes. Returns the unsubscribe function.
 *
 * @example const stop = onSystemIdleStateChanged((state) => console.log(state))
 */
export function onSystemIdleStateChanged(
  listener: (state: SystemIdleState) => void | Promise<void>,
): () => void {
  browser.idle.onStateChanged.addListener(listener);
  return () => browser.idle.onStateChanged.removeListener(listener);
}

/** The state right now for a threshold in seconds: used when no change event can be relied on. */
export function readSystemIdleState(thresholdSeconds: number): Promise<SystemIdleState> {
  return browser.idle.queryState(thresholdSeconds);
}

/** Sets how many seconds without input make the browser report `idle`. */
export function applyIdleDetectionInterval(thresholdSeconds: number): void {
  browser.idle.setDetectionInterval(thresholdSeconds);
}
