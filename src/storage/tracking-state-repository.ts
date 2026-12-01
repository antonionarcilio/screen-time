import { INITIAL_TRACKING_STATE } from '@/core/session-tracking/tracking-state';
import {
  onSessionValueChanged,
  readSessionValue,
  writeSessionValue,
} from '@/platform/session-storage';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { trackingStateSchema, type TrackingState } from '@/schemas/tracking-state';

const STORAGE_KEY = 'trackingState';

/** The tracking state kept in session storage; empty means a fresh browser session. */
export async function loadTrackingState(): Promise<TrackingState> {
  const stored = await readSessionValue(STORAGE_KEY);
  if (stored === undefined) return INITIAL_TRACKING_STATE;
  return parseOrThrow(trackingStateSchema, stored, 'stored tracking state');
}

/** Persists the state (focused tab and interval in progress) so a worker restart loses nothing. */
export async function saveTrackingState(state: TrackingState): Promise<void> {
  await writeSessionValue(
    STORAGE_KEY,
    parseOrThrow(trackingStateSchema, state, 'tracking state to save'),
  );
}

/** Subscribes to tracking state changes so pages can show the interval in progress live. */
export function onTrackingStateChanged(listener: () => void): () => void {
  return onSessionValueChanged(STORAGE_KEY, listener);
}
