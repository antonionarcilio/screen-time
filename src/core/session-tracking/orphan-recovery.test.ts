import type { TrackingState } from '@/schemas/tracking-state';
import { INITIAL_TRACKING_STATE } from './tracking-state';
import { ORPHAN_THRESHOLD_MS, recoverOrphanedInterval, stampHeartbeat } from './orphan-recovery';

const state = (openInterval: TrackingState['openInterval']): TrackingState => ({
  focusedTab: null,
  openInterval,
  idle: false,
  locked: false,
  windowFullscreen: false,
  openObservedSession: null,
});

describe('orphan recovery rule', () => {
  it('closes at the last heartbeat once the threshold has passed', () => {
    const stamped = stampHeartbeat(state({ hostname: 'a.com', startedAt: 0 }), 60_000);
    const result = recoverOrphanedInterval(stamped, 60_000 + ORPHAN_THRESHOLD_MS + 1);

    expect(result.interval).toEqual({ hostname: 'a.com', startedAt: 0, endedAt: 60_000 });
    expect(result.state.openInterval).toBeNull();
  });

  it('keeps the interval while the last sign of life is within the threshold', () => {
    const current = state({ hostname: 'a.com', startedAt: 0, lastHeartbeatAt: 60_000 });
    const result = recoverOrphanedInterval(current, 60_000 + ORPHAN_THRESHOLD_MS);

    expect(result).toEqual({ state: current, interval: null, observedSpan: null });
  });

  it('falls back to the start when no heartbeat arrived and drops the empty interval', () => {
    const result = recoverOrphanedInterval(
      state({ hostname: 'a.com', startedAt: 5_000 }),
      5_000 + ORPHAN_THRESHOLD_MS + 1,
    );

    expect(result.interval).toBeNull();
    expect(result.state.openInterval).toBeNull();
  });

  it('does nothing without an interval in progress', () => {
    const current = state(null);
    expect(recoverOrphanedInterval(current, 10 ** 9).state).toBe(current);
    expect(stampHeartbeat(current, 1)).toBe(current);
  });
});

describe('orphan recovery of an observed session', () => {
  const observingState = {
    ...INITIAL_TRACKING_STATE,
    openObservedSession: { hostname: 'reddit.com', startedAt: 0, lastHeartbeatAt: 60_000 },
  };

  it('closes it at the last heartbeat as an observed span, not an interval', () => {
    const result = recoverOrphanedInterval(observingState, 60_000 + ORPHAN_THRESHOLD_MS + 1);

    expect(result.interval).toBeNull();
    expect(result.observedSpan).toEqual({ hostname: 'reddit.com', startedAt: 0, endedAt: 60_000 });
    expect(result.state.openObservedSession).toBeNull();
  });

  it('keeps it while the last sign of life is within the threshold', () => {
    const result = recoverOrphanedInterval(observingState, 60_000 + ORPHAN_THRESHOLD_MS);

    expect(result).toEqual({ state: observingState, interval: null, observedSpan: null });
  });

  it('is stamped by the heartbeat like an interval', () => {
    const stamped = stampHeartbeat(observingState, 90_000);

    expect(stamped.openObservedSession?.lastHeartbeatAt).toBe(90_000);
  });
});
