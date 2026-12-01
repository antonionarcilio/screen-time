import { isValidHostname } from '@/core/monitoring-rules/hostname';
import { findMatchingRule, type HostnameRule } from '@/core/monitoring-rules/matching';
import type { Interval } from '@/schemas/interval';
import type { FocusedTab, TrackingState } from '@/schemas/tracking-state';

/** A tab as the platform layer saw it: hostname already resolved from the URL (null if not http(s)). */
export interface ObservedTab {
  windowId: number;
  tabId: number;
  hostname: string | null;
  incognito: boolean;
}

export type TrackingEvent =
  /** The focused window changed (or focus left the browser: `tab` is null). `tab` is its active tab. */
  | { type: 'focus-changed'; tab: ObservedTab | null }
  /** Another tab became the active tab of its window. */
  | { type: 'tab-activated'; tab: ObservedTab }
  /** A tab loaded another address (possibly another site). */
  | { type: 'tab-navigated'; tab: ObservedTab }
  /** The system went idle or locked (`idle: true`) or the user is active again (`idle: false`). */
  | { type: 'idle-state-changed'; idle: boolean };

/** Settings that change which tabs count; passed in so the core never reads storage. */
export interface TrackingPolicy {
  /** When false (the default setting), tabs of incognito windows never count. */
  trackIncognito: boolean;
}

type TabEvent = Exclude<TrackingEvent, { type: 'idle-state-changed' }>;

export interface TrackingResult {
  state: TrackingState;
  /** The interval that just closed and must be persisted, if any. */
  interval: Interval | null;
}

// Single place that decides "does this tab count" (its idle half is `countedHostname` below).
export function resolveMonitoredHostname(
  tab: ObservedTab,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): string | null {
  if (tab.incognito && !policy.trackIncognito) return null;
  if (tab.hostname === null) return null;
  // A hostname the interval schema would reject (e.g. an underscore label) is skipped, not thrown.
  if (!isValidHostname(tab.hostname)) return null;
  return findMatchingRule(rules, tab.hostname) ? tab.hostname : null;
}

function toFocusedTab(
  tab: ObservedTab,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): FocusedTab {
  return {
    windowId: tab.windowId,
    tabId: tab.tabId,
    monitoredHostname: resolveMonitoredHostname(tab, rules, policy),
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
function countedHostname(state: TrackingState): string | null {
  if (state.idle) return null;
  return state.focusedTab?.monitoredHostname ?? null;
}

// Closes the open interval when it no longer matches what counts now, then opens the next one.
// A non-positive duration (clock moved backwards, instant switch) is dropped, never stored.
function reconcileOpenInterval(state: TrackingState, at: number): TrackingResult {
  const target = countedHostname(state);
  const open = state.openInterval;
  if ((open?.hostname ?? null) === target) return { state, interval: null };
  const closed =
    open && at > open.startedAt
      ? { hostname: open.hostname, startedAt: open.startedAt, endedAt: at }
      : null;
  const openInterval = target === null ? null : { hostname: target, startedAt: at };
  return { state: { ...state, openInterval }, interval: closed };
}

/**
 * Pure counting rule: current state + event + time -> new state and zero or one closed interval.
 * Time counts only while the window is focused AND the tab is the active one AND its hostname
 * matches an enabled rule AND the system is not idle or locked; http(s) filtering and incognito are applied here too
 * (incognito only counts when `policy.trackIncognito` is true). Never reads the clock, storage or
 * any browser API: `at` is epoch milliseconds passed in by the caller.
 *
 * @example
 * const opened = trackSession(INITIAL_TRACKING_STATE, { type: 'focus-changed', tab }, 1_000, rules, policy);
 * const closed = trackSession(opened.state, { type: 'focus-changed', tab: null }, 9_000, rules, policy);
 * // closed.interval -> { hostname: 'facebook.com', startedAt: 1_000, endedAt: 9_000 }
 */
export function trackSession(
  state: TrackingState,
  event: TrackingEvent,
  at: number,
  rules: readonly HostnameRule[],
  policy: TrackingPolicy,
): TrackingResult {
  if (event.type === 'idle-state-changed') {
    return reconcileOpenInterval({ ...state, idle: event.idle }, at);
  }
  const focusedTab = nextFocusedTab(state, event, rules, policy);
  if (focusedTab === undefined) return { state, interval: null };
  return reconcileOpenInterval({ ...state, focusedTab }, at);
}
