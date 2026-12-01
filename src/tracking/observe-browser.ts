import { hostnameFromTrackableUrl } from '@/core/session-tracking/trackable-url';
import type { ObservedTab, TrackingEvent } from '@/core/session-tracking/session-tracking';
import { readActiveTab, readTab, type BrowserTab } from '@/platform/tabs';
import { readSystemIdleState, type SystemIdleState } from '@/platform/idle';
import { readFocusedWindowId, readWindowFullscreen } from '@/platform/windows';

// The URL is turned into a hostname right here and dropped: nothing past this point sees it.
function toObservedTab(tab: BrowserTab): ObservedTab {
  return {
    windowId: tab.windowId,
    tabId: tab.tabId,
    hostname: hostnameFromTrackableUrl(tab.url),
    incognito: tab.incognito,
  };
}

/** Focus moved to a window (or left the browser: null); reads that window's active tab. */
export async function buildFocusChangedEvent(windowId: number | null): Promise<TrackingEvent> {
  if (windowId === null) return { type: 'focus-changed', tab: null, fullscreen: false };
  const activeTab = await readActiveTab(windowId);
  const fullscreen = await readWindowFullscreen(windowId);
  return { type: 'focus-changed', tab: activeTab && toObservedTab(activeTab), fullscreen };
}

/** Re-reads who has focus right now: used at browser start and after the rules changed. */
export async function buildCurrentFocusEvent(): Promise<TrackingEvent> {
  return buildFocusChangedEvent(await readFocusedWindowId());
}

/** A window's bounds changed (maybe it entered or left full screen); reads its state fresh. */
export async function buildWindowStateChangedEvent(windowId: number): Promise<TrackingEvent> {
  return {
    type: 'window-state-changed',
    windowId,
    fullscreen: await readWindowFullscreen(windowId),
  };
}

/**
 * Re-reads the focused window's full-screen state: the heartbeat backstop for a state change
 * whose event was missed (worker asleep, browser without the event). Null when nothing is focused.
 */
export async function buildCurrentWindowStateEvent(): Promise<TrackingEvent | null> {
  const windowId = await readFocusedWindowId();
  return windowId === null ? null : buildWindowStateChangedEvent(windowId);
}

/** A tab became active; null when it was closed before it could be read. */
export async function buildTabActivatedEvent(tabId: number): Promise<TrackingEvent | null> {
  const tab = await readTab(tabId);
  return tab && { type: 'tab-activated', tab: toObservedTab(tab) };
}

/** A tab navigated; its URL arrives with the browser event. */
export function buildTabNavigatedEvent(tab: BrowserTab): TrackingEvent {
  return { type: 'tab-navigated', tab: toObservedTab(tab) };
}

/** Both `idle` and `locked` stop counting (unless the full-screen rule applies to plain idle). */
export function buildIdleStateChangedEvent(state: SystemIdleState): TrackingEvent {
  return { type: 'idle-state-changed', idle: state !== 'active', locked: state === 'locked' };
}

/** Re-reads the idle state for a threshold: used at startup and after the threshold changed. */
export async function buildCurrentIdleEvent(thresholdSeconds: number): Promise<TrackingEvent> {
  return buildIdleStateChangedEvent(await readSystemIdleState(thresholdSeconds));
}
