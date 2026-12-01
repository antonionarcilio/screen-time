import type { TrackingState } from '@/schemas/tracking-state';
import { ORPHAN_THRESHOLD_MS, recoverOrphanedInterval, stampHeartbeat } from './orphan-recovery';

const state = (openInterval: TrackingState['openInterval']): TrackingState => ({
  focusedTab: null,
  openInterval,
  idle: false,
  locked: false,
  windowFullscreen: false,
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

    expect(result).toEqual({ state: current, interval: null });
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
