import type { HostnameRule } from '@/core/monitoring-rules/matching';
import type { TrackingState } from '@/schemas/tracking-state';
import {
  trackSession,
  type ObservedTab,
  type TrackingEvent,
  type TrackingPolicy,
} from './session-tracking';
import { INITIAL_TRACKING_STATE } from './tracking-state';

const rules: HostnameRule[] = [{ hostnamePattern: 'youtube.com', enabled: true }];
const tab: ObservedTab = { windowId: 1, tabId: 1, hostname: 'youtube.com', incognito: false };
const optedIn: TrackingPolicy = {
  trackIncognito: false,
  fullscreenBehavior: 'counts-when-idle',
  monitoringMode: 'allowlist',
  excludedHostnames: [],
};
const optedOut: TrackingPolicy = { ...optedIn, fullscreenBehavior: 'normal' };
const never: TrackingPolicy = { ...optedIn, fullscreenBehavior: 'never-counts' };

function run(policy: TrackingPolicy, events: TrackingEvent[]): TrackingState {
  return events.reduce(
    (state, event, index) => trackSession(state, event, index * 1_000, rules, policy).state,
    INITIAL_TRACKING_STATE,
  );
}

const focusFullscreen: TrackingEvent = { type: 'focus-changed', tab, fullscreen: true };
const idle: TrackingEvent = { type: 'idle-state-changed', idle: true, locked: false };
const locked: TrackingEvent = { type: 'idle-state-changed', idle: true, locked: true };

// Support for the seam 1 tests: the pure rule on its own.
describe('full screen rule of the tracking core', () => {
  it('counts an idle full-screen window only when the option is on', () => {
    expect(run(optedIn, [focusFullscreen, idle]).openInterval).not.toBeNull();
    expect(run(optedOut, [focusFullscreen, idle]).openInterval).toBeNull();
  });

  it('never counts a full-screen window in "never-counts" mode, active or idle, but a normal one yes', () => {
    const focusNormal: TrackingEvent = { ...focusFullscreen, fullscreen: false };
    expect(run(never, [focusFullscreen]).openInterval).toBeNull();
    expect(run(never, [focusFullscreen, idle]).openInterval).toBeNull();
    expect(run(never, [focusNormal]).openInterval).not.toBeNull();
    expect(run(optedOut, [focusFullscreen]).openInterval).not.toBeNull();
  });

  it('never counts a locked screen', () => {
    expect(run(optedIn, [focusFullscreen, locked]).openInterval).toBeNull();
  });

  it('ignores the state of a window that is not the focused one', () => {
    const otherWindow: TrackingEvent = {
      type: 'window-state-changed',
      windowId: 2,
      fullscreen: true,
    };
    expect(
      run(optedIn, [{ ...focusFullscreen, fullscreen: false }, idle, otherWindow]).openInterval,
    ).toBeNull();
  });

  it('returns the same state for a window event that changes nothing', () => {
    const state = run(optedIn, [focusFullscreen]);
    const unchanged: TrackingEvent = {
      type: 'window-state-changed',
      windowId: 1,
      fullscreen: true,
    };
    expect(trackSession(state, unchanged, 5_000, rules, optedIn)).toEqual({
      state,
      interval: null,
      observedSpan: null,
    });
  });
});
