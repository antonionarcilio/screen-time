import { isValidHostname } from '@/core/monitoring-rules/hostname';
import type { HostnameRule } from '@/core/monitoring-rules/matching';
import type { ObservedSpan } from '@/core/observation/observed-buckets';
import type { Interval } from '@/schemas/interval';
import type { FullscreenBehavior, MonitoringMode } from '@/schemas/settings';
import type { FocusedTab, TrackingState } from '@/schemas/tracking-state';
import { classifyHostname, type TrackingTier } from './tracking-tier';

/** A tab as the platform layer saw it: hostname already resolved from the URL (null if not http(s)). */
export interface ObservedTab {
  windowId: number;
  tabId: number;
  hostname: string | null;
  incognito: boolean;
}

export type TrackingEvent =
  /**
   * The focused window changed (or focus left the browser: `tab` is null). `tab` is its active tab
   * and `fullscreen` whether that window is in full screen (false when focus left the browser).
   */
  | { type: 'focus-changed'; tab: ObservedTab | null; fullscreen: boolean }
  /** Another tab became the active tab of its window. */
  | { type: 'tab-activated'; tab: ObservedTab }
  /** A tab loaded another address (possibly another site). */
  | { type: 'tab-navigated'; tab: ObservedTab }
  /**
   * The system went idle or locked (`idle: true`) or the user is active again (`idle: false`).
   * `locked` tells a locked screen apart from plain idleness: only the latter can be overridden.
   */
  | { type: 'idle-state-changed'; idle: boolean; locked: boolean }
  /** A window entered or left full screen (any window: only the focused one matters here). */
  | { type: 'window-state-changed'; windowId: number; fullscreen: boolean };

/** Settings that change which tabs count; passed in so the core never reads storage. */
export interface TrackingPolicy {
  /** When false (the default setting), tabs of incognito windows never count. */
  trackIncognito: boolean;
  /**
   * How a focused window in full screen counts: "normal" like any window (the default),
   * "counts-when-idle" keeps counting while the system reports idle (never while locked, whatever
   * the audio), "never-counts" leaves a full-screen window out even while the user is active.
   */
  fullscreenBehavior: FullscreenBehavior;
  /** "all" also observes the sites outside the list; "allowlist" (the default) ignores them. */
  monitoringMode: MonitoringMode;
  /** Normalized hostnames never recorded, each covering its subdomains (empty until the list exists). */
  excludedHostnames: readonly string[];
}

type TabEvent = Extract<
  TrackingEvent,
  { type: 'focus-changed' | 'tab-activated' | 'tab-navigated' }
>;

export interface TrackingResult {
  state: TrackingState;
  /** The interval that just closed and must be persisted, if any. */
  interval: Interval | null;
  /** The observed session that just closed and must be added to the buckets, if any. */
  observedSpan: ObservedSpan | null;
}

// Single place that decides "does this tab count, and how" (its idle half is `isInactive` below).
function classifyTab(
  tab: ObservedTab,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): TrackingTier {
  if (tab.incognito && !policy.trackIncognito) return 'ignored';
  if (tab.hostname === null) return 'ignored';
  // A hostname the interval schema would reject (e.g. an underscore label) is skipped, not thrown.
  if (!isValidHostname(tab.hostname)) return 'ignored';
  const { monitoringMode, excludedHostnames } = policy;
  return classifyHostname({ hostname: tab.hostname, monitoringMode, rules, excludedHostnames });
}

function hostnameOfTier(
  tab: ObservedTab,
  tier: TrackingTier,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): string | null {
  return classifyTab(tab, rules, policy) === tier ? tab.hostname : null;
}

/** The hostname of a tab an enabled rule covers (the monitored tier), otherwise null. */
export function resolveMonitoredHostname(
  tab: ObservedTab,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): string | null {
  return hostnameOfTier(tab, 'monitored', rules, policy);
}

function toFocusedTab(
  tab: ObservedTab,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): FocusedTab {
  return {
    windowId: tab.windowId,
    tabId: tab.tabId,
    monitoredHostname: hostnameOfTier(tab, 'monitored', rules, policy),
    observedHostname: hostnameOfTier(tab, 'observed', rules, policy),
  };
}

// Events about a tab other than the focused one never change what counts: a background tab
// navigating, or an activation in a window that is not focused, must not move the interval.
function nextFocusedTab(
  state: TrackingState,
  event: TabEvent,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): FocusedTab | null | undefined {
  const current = state.focusedTab;
  if (event.type === 'focus-changed') return event.tab && toFocusedTab(event.tab, rules, policy);
  if (current?.windowId !== event.tab.windowId) return undefined;
  if (event.type === 'tab-navigated' && current.tabId !== event.tab.tabId) return undefined;
  return toFocusedTab(event.tab, rules, policy);
}

// Idle and locked never count, even when the tab plays media: the idle flag overrides the tab.
// Full screen is the one thing the user can change. "counts-when-idle" opts in to plain idleness in
// a full-screen focused window still counting (someone watching a video without touching anything
// is not away); "never-counts" leaves a full-screen window out even while the user is active (a
// user who watches in full screen with the mouse moving would otherwise still be counted, because
// the browser then reports them active). A locked screen never counts in any mode. The full-screen
// fact is the window state from the windows API, which a real Chrome reports for a page-requested
// full screen such as a YouTube video; a browser that did not would only recognise browser-level
// full screen (F11), a limitation documented in the setting's help text.
function isInactive(state: TrackingState, policy: TrackingPolicy): boolean {
  if (state.locked) return true;
  if (policy.fullscreenBehavior === 'never-counts' && state.windowFullscreen) return true;
  if (!state.idle) return false;
  return !(policy.fullscreenBehavior === 'counts-when-idle' && state.windowFullscreen);
}

function countedHostname(state: TrackingState, policy: TrackingPolicy): string | null {
  if (isInactive(state, policy)) return null;
  return state.focusedTab?.monitoredHostname ?? null;
}

// Observed time follows exactly the same inactivity rules as monitored time, so the two compare.
function countedObservedHostname(state: TrackingState, policy: TrackingPolicy): string | null {
  if (isInactive(state, policy)) return null;
  return state.focusedTab?.observedHostname ?? null;
}

// Closes the open interval when it no longer matches what counts now, then opens the next one.
// A non-positive duration (clock moved backwards, instant switch) is dropped, never stored.
function reconcileOpenInterval(
  state: TrackingState,
  at: number,
  policy: TrackingPolicy,
): Pick<TrackingResult, 'state' | 'interval'> {
  const target = countedHostname(state, policy);
  const open = state.openInterval;
  if ((open?.hostname ?? null) === target) return { state, interval: null };
  const closed =
    open && at > open.startedAt
      ? { hostname: open.hostname, startedAt: open.startedAt, endedAt: at }
      : null;
  const openInterval = target === null ? null : { hostname: target, startedAt: at };
  return { state: { ...state, openInterval }, interval: closed };
}

// Same shape as the interval reconciliation, but the closed stretch is an observed span (it will be
// split into buckets by the caller, never stored as an interval).
function reconcileObservedSession(
  state: TrackingState,
  at: number,
  policy: TrackingPolicy,
): Pick<TrackingResult, 'state' | 'observedSpan'> {
  const target = countedObservedHostname(state, policy);
  const open = state.openObservedSession;
  if ((open?.hostname ?? null) === target) return { state, observedSpan: null };
  const observedSpan =
    open && at > open.startedAt
      ? { hostname: open.hostname, startedAt: open.startedAt, endedAt: at }
      : null;
  const openObservedSession = target === null ? null : { hostname: target, startedAt: at };
  return { state: { ...state, openObservedSession }, observedSpan };
}

/**
 * Pure counting rule: current state + event + time -> new state and zero or one closed interval.
 * Time counts only while the window is focused AND the tab is the active one AND its hostname
 * matches an enabled rule AND the system is not idle or locked (idle alone is overridden by a
 * full-screen focused window when `policy.fullscreenBehavior` is "counts-when-idle"); http(s) filtering and
 * incognito are applied here too (incognito only counts when `policy.trackIncognito` is true).
 * A hostname no rule covers follows the same rules when `policy.monitoringMode` is "all", but it
 * closes into `observedSpan` (bucket material) instead of `interval`. Never reads the clock,
 * storage or any browser API: `at` is epoch milliseconds passed in by the caller.
 *
 * @example
 * const opened = trackSession(INITIAL_TRACKING_STATE, { type: 'focus-changed', tab, fullscreen: false }, 1_000, rules, policy);
 * const closed = trackSession(opened.state, { type: 'focus-changed', tab: null, fullscreen: false }, 9_000, rules, policy);
 * // closed.interval -> { hostname: 'facebook.com', startedAt: 1_000, endedAt: 9_000 }
 */
export function trackSession(
  state: TrackingState,
  event: TrackingEvent,
  at: number,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): TrackingResult {
  const next = applyEventToState(state, event, rules, policy);
  if (next === state) return { state, interval: null, observedSpan: null };
  const monitored = reconcileOpenInterval(next, at, policy);
  const observed = reconcileObservedSession(monitored.state, at, policy);
  return {
    state: observed.state,
    interval: monitored.interval,
    observedSpan: observed.observedSpan,
  };
}

// A window event only matters for the focused window, and Chromium fires bounds events on every
// resize: an unchanged fact must not rewrite the stored state.
function applyWindowStateEvent(
  state: TrackingState,
  event: Extract<TrackingEvent, { type: 'window-state-changed' }>,
): TrackingState {
  if (state.focusedTab?.windowId !== event.windowId) return state;
  if (state.windowFullscreen === event.fullscreen) return state;
  return { ...state, windowFullscreen: event.fullscreen };
}

// The state after the event, before the open interval is reconciled; the same object when the
// event changes nothing that counts.
function applyEventToState(
  state: TrackingState,
  event: TrackingEvent,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): TrackingState {
  if (event.type === 'idle-state-changed') {
    return { ...state, idle: event.idle, locked: event.locked };
  }
  if (event.type === 'window-state-changed') return applyWindowStateEvent(state, event);
  const focusedTab = nextFocusedTab(state, event, rules, policy);
  if (focusedTab === undefined) return state;
  if (event.type === 'focus-changed') {
    return { ...state, focusedTab, windowFullscreen: event.fullscreen };
  }
  return { ...state, focusedTab };
}
