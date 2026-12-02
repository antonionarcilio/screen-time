import type { TrackingState } from '@/schemas/tracking-state';

/** Nothing focused, nothing open: the state after a browser start. */
export const INITIAL_TRACKING_STATE: TrackingState = {
  focusedTab: null,
  openInterval: null,
  openObservedSession: null,
  idle: false,
  locked: false,
  windowFullscreen: false,
};
