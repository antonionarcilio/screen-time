import { onBrowserSessionStart } from '@/platform/lifecycle';
import { onTabActivated, onTabNavigated } from '@/platform/tabs';
import { onWindowFocusChanged } from '@/platform/windows';
import { onMonitoringRulesChanged } from '@/storage/monitoring-rule-repository';
import {
  buildCurrentFocusEvent,
  buildFocusChangedEvent,
  buildTabActivatedEvent,
  buildTabNavigatedEvent,
} from './observe-browser';
import { registerHeartbeatTracking } from './heartbeat-tracking';
import { registerIdleTracking, type IdleTracking } from './idle-tracking';
import {
  createSessionTracker,
  type SessionTracker,
  type SessionTrackerDependencies,
} from './session-tracker';

/**
 * Subscribes the tracker to every browser signal that decides what counts. Must run synchronously
 * at the top level of the background worker so the browser can wake it for these events. Returns
 * one function that removes every subscription (used to simulate a worker restart in tests).
 *
 * @example const stop = registerTrackingListeners({ database, now: Date.now })
 */
export function registerTrackingListeners(dependencies: SessionTrackerDependencies): () => void {
  const tracker = createSessionTracker(dependencies);
  const refreshFocus = () => tracker.track(buildCurrentFocusEvent);
  const idle = registerIdleTracking(tracker);
  const heartbeat = registerHeartbeatTracking(tracker, refreshFocus);
  const subscriptions = [
    ...subscribeToBrowserEvents(tracker, refreshFocus, idle),
    idle.stop,
    heartbeat.stop,
    // Tab hostnames outside the rules are never kept, so a rule change re-reads the focused tab.
    onMonitoringRulesChanged(() => {
      tracker.forgetRules();
      return refreshFocus();
    }),
  ];
  return () => subscriptions.forEach((unsubscribe) => unsubscribe());
}

function subscribeToBrowserEvents(
  tracker: SessionTracker,
  refreshFocus: () => Promise<void>,
  idle: IdleTracking,
): Array<() => void> {
  return [
    onWindowFocusChanged((windowId) => tracker.track(() => buildFocusChangedEvent(windowId))),
    onTabActivated(({ tabId }) => tracker.track(() => buildTabActivatedEvent(tabId))),
    onTabNavigated((tab) => tracker.track(async () => buildTabNavigatedEvent(tab))),
    onBrowserSessionStart(async () => {
      await refreshFocus();
      await idle.refresh();
    }),
  ];
}
