import { onBrowserSessionStart } from '@/platform/lifecycle';
import { onTabActivated, onTabNavigated } from '@/platform/tabs';
import { onWindowFocusChanged, onWindowBoundsChanged } from '@/platform/windows';
import { onExcludedHostnamesChanged } from '@/storage/exclusion-list-repository';
import { onMonitoringRulesChanged } from '@/storage/monitoring-rule-repository';
import { onSettingsChanged } from '@/storage/settings-repository';
import {
  buildCurrentFocusEvent,
  buildFocusChangedEvent,
  buildTabActivatedEvent,
  buildTabNavigatedEvent,
  buildWindowStateChangedEvent,
} from './observe-browser';
import { registerLimitEnforcement } from './limit-enforcement-registration';
import { createFocusRecheck } from './focus-recheck';
import { registerHeartbeatTracking } from './heartbeat-tracking';
import { registerObservedRetentionCleanup } from './observed-retention-cleanup';
import { registerIdleTracking, type IdleTracking } from './idle-tracking';
import {
  createSessionTracker,
  type SessionTracker,
  type SessionTrackerDependencies,
} from './session-tracker';

// Tab hostnames outside the rules are never kept, and the incognito verdict was taken under the old
// setting, so a change to either re-reads the focused tab.
function registerConfigurationRefresh(tracker: SessionTracker, refreshFocus: () => Promise<void>) {
  return [
    onMonitoringRulesChanged(() => {
      tracker.forgetRules();
      return refreshFocus();
    }),
    // An excluded site stops being recorded at once, even if it is the tab in focus right now.
    onExcludedHostnamesChanged(() => {
      tracker.forgetExclusions();
      return refreshFocus();
    }),
    onSettingsChanged(() => {
      tracker.forgetSettings();
      return refreshFocus();
    }),
  ];
}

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
    registerObservedRetentionCleanup(dependencies),
    ...registerLimitEnforcement(tracker, dependencies),
    ...registerConfigurationRefresh(tracker, refreshFocus),
  ];
  return () => subscriptions.forEach((unsubscribe) => unsubscribe());
}

// A focus change is read first and re-read once shortly after when focus left the browser.
function subscribeToFocusChanges(
  tracker: SessionTracker,
  refreshFocus: () => Promise<void>,
): () => void {
  const recheck = createFocusRecheck(refreshFocus);
  const stopListening = onWindowFocusChanged(async (windowId) => {
    await tracker.track(() => buildFocusChangedEvent(windowId));
    recheck.afterFocusEvent(windowId);
  });
  return () => {
    recheck.cancel();
    stopListening();
  };
}

function subscribeToBrowserEvents(
  tracker: SessionTracker,
  refreshFocus: () => Promise<void>,
  idle: IdleTracking,
): Array<() => void> {
  return [
    subscribeToFocusChanges(tracker, refreshFocus),
    onWindowBoundsChanged((windowId) =>
      tracker.track(() => buildWindowStateChangedEvent(windowId)),
    ),
    onTabActivated(({ tabId }) => tracker.track(() => buildTabActivatedEvent(tabId))),
    onTabNavigated((tab) => tracker.track(async () => buildTabNavigatedEvent(tab))),
    onBrowserSessionStart(async () => {
      await refreshFocus();
      await idle.refresh();
    }),
  ];
}
