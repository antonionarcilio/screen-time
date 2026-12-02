/** How long after a "no window" focus event the focus is read a second time. */
export const FOCUS_RECHECK_DELAY_MS = 1_000;

export interface FocusRecheck {
  /** Call with every focus event: schedules the second read after a loss, cancels a pending one. */
  afterFocusEvent(windowId: number | null): void;
  /** Cancels a pending second read, so nothing fires after the listeners were removed. */
  cancel(): void;
}

/**
 * Chrome on Linux reports "no window" when focus moves between its own windows and may then send
 * nothing for the window that received it, leaving the tracker believing nothing has focus until
 * the next event (the user saw minutes of a focused YouTube window uncounted). A real loss of focus
 * stays a loss on the second read, so reading again shortly after costs nothing. The timer is
 * cancelable because the subscription that owns it can be removed (a worker restart in tests).
 *
 * @example const recheck = createFocusRecheck(refreshFocus); recheck.afterFocusEvent(null)
 */
export function createFocusRecheck(refreshFocus: () => Promise<void>): FocusRecheck {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  return {
    afterFocusEvent(windowId) {
      cancel();
      if (windowId !== null) return;
      timer = setTimeout(() => void refreshFocus(), FOCUS_RECHECK_DELAY_MS);
    },
    cancel,
  };
}
