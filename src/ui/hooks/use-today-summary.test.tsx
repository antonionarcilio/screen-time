import { act, renderHook, waitFor } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addInterval } from '@/storage/interval-repository';
import { addMonitoringRule, removeMonitoringRule } from '@/storage/monitoring-rule-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { createFakeClock } from '@/testing/fake-clock';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { useTodaySummary } from './use-today-summary';

const at = (hour: number, minute = 0) => new Date(2026, 0, 15, hour, minute).getTime();
const minutes = (count: number) => count * 60_000;
const facebook = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

function setup(nowAt = at(18)) {
  const database = createMemoryScreenTimeDatabase();
  const clock = createFakeClock(nowAt);
  const view = renderHook(() => useTodaySummary(database, clock.now));
  return { database, clock, view };
}

function readySummary(view: ReturnType<typeof setup>['view']) {
  const state = view.result.current;
  if (state.status !== 'ready') throw new Error(`Not ready: got ${state.status}`);
  return state;
}

describe('useTodaySummary', () => {
  afterEach(() => vi.restoreAllMocks());

  it('summarizes stored intervals with the rule display name', async () => {
    const { database, view } = setup();
    await addMonitoringRule(facebook);
    await addInterval(database, {
      hostname: 'm.facebook.com',
      startedAt: at(9),
      endedAt: at(9, 30),
    });

    await waitFor(() => {
      expect(readySummary(view).summary.sites).toMatchObject([
        { displayName: 'Facebook', durationMilliseconds: minutes(30) },
      ]);
    });
  });

  it('updates live when an interval is stored', async () => {
    const { database, view } = setup();
    await waitFor(() => readySummary(view));

    await addInterval(database, { hostname: 'youtube.com', startedAt: at(9), endedAt: at(9, 5) });

    await waitFor(() => {
      const state = view.result.current;
      expect(state.status === 'ready' && state.summary.totalMilliseconds).toBe(minutes(5));
    });
  });

  it('includes the open interval from session storage and grows with the clock', async () => {
    // Fake timers would also freeze waitFor's polling, so capture the tick callback instead.
    const ticks: (() => void)[] = [];
    const realSetInterval = globalThis.setInterval;
    vi.spyOn(globalThis, 'setInterval').mockImplementation(((
      callback: () => void,
      delay?: number,
    ) => {
      if (delay === 1_000) ticks.push(callback);
      return realSetInterval(callback, delay);
    }) as never);
    const { clock, view } = setup();
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'facebook.com', startedAt: at(17, 50) },
    });
    await waitFor(() => {
      expect(readySummary(view).summary.totalMilliseconds).toBe(minutes(10));
    });

    clock.advance(minutes(5));
    act(() => ticks.forEach((tick) => tick()));

    await waitFor(() => {
      expect(readySummary(view).summary.totalMilliseconds).toBe(minutes(15));
    });
  });

  it('keeps recorded time under the raw hostname after the rule is removed', async () => {
    const { database, view } = setup();
    const rule = await addMonitoringRule(facebook);
    await addInterval(database, { hostname: 'facebook.com', startedAt: at(9), endedAt: at(9, 30) });
    await waitFor(() => expect(readySummary(view).summary.sites[0]?.displayName).toBe('Facebook'));

    await removeMonitoringRule(rule.id);

    await waitFor(() =>
      expect(readySummary(view).summary.sites[0]?.displayName).toBe('facebook.com'),
    );
  });

  it('reports a failure when stored rules are corrupted', async () => {
    await fakeBrowser.storage.local.set({ monitoringRules: 'broken' });
    const { view } = setup();
    await waitFor(() => expect(view.result.current.status).toBe('failed'));
  });
});
