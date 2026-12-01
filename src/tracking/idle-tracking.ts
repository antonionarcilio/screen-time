import { applyIdleDetectionInterval, onSystemIdleStateChanged } from '@/platform/idle';
import { onSettingsChanged, loadSettings } from '@/storage/settings-repository';
import { buildCurrentIdleEvent, buildIdleStateChangedEvent } from './observe-browser';
import type { SessionTracker } from './session-tracker';

/**
 * Hands the stored idle threshold to the browser idle detection and returns it. Needed on every
 * worker start (the browser does not keep it across a worker restart) and whenever it changes.
 */
async function applyStoredIdleThreshold(): Promise<number> {
  const { idleThresholdSeconds } = await loadSettings();
  applyIdleDetectionInterval(idleThresholdSeconds);
  return idleThresholdSeconds;
}

export interface IdleTracking {
  /** Applies the stored threshold, then re-reads the idle state under it. */
  refresh(): Promise<void>;
  stop(): void;
}

/**
 * Wires idle and lock changes into the tracker and keeps the browser idle threshold in sync with
 * the settings. Refreshing re-reads the state because lowering the threshold while the user is
 * already inactive must stop counting now, not at the next change event. Starts with a refresh.
 *
 * @example const idle = registerIdleTracking(tracker); await idle.refresh()
 */
export function registerIdleTracking(tracker: SessionTracker): IdleTracking {
  const refresh = () =>
    tracker.track(async () => buildCurrentIdleEvent(await applyStoredIdleThreshold()));
  const unsubscribes = [
    onSystemIdleStateChanged((state) =>
      tracker.track(async () => buildIdleStateChangedEvent(state)),
    ),
    onSettingsChanged(refresh),
  ];
  void refresh();
  return { refresh, stop: () => unsubscribes.forEach((unsubscribe) => unsubscribe()) };
}
