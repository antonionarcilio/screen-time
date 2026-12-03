import { renderHook, waitFor } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addCategory } from '@/storage/category-repository';
import { addInterval } from '@/storage/interval-repository';
import { addLimit } from '@/storage/limit-repository';
import { recordLimitOverride } from '@/storage/limit-override-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { createFakeClock } from '@/testing/fake-clock';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { useActiveSite } from './use-active-site';

const SAO_PAULO = 'America/Sao_Paulo';
const minutes = (count: number) => count * 60_000;
// São Paulo is UTC-3 all year since 2019: local 09:00 on 2026-01-15 is 12:00 UTC.
const saoPauloAt = (hour: number, minute = 0) => Date.UTC(2026, 0, 15, hour + 3, minute);
const facebook = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };
const softLimit = { allowanceMinutes: 60, mode: 'soft', extraMinutes: 5, enabled: true } as const;

function showActiveTab(url: string | undefined) {
  fakeBrowser.tabs.query = (async () => (url === undefined ? [] : [{ id: 1, url }])) as never;
}

function setup() {
  const database = createMemoryScreenTimeDatabase();
  const clock = createFakeClock(saoPauloAt(18));
  const view = renderHook(() => useActiveSite(database, clock.now, SAO_PAULO));
  return { database, view };
}

async function readySite(view: ReturnType<typeof setup>['view']) {
  await waitFor(() => expect(view.result.current.status).toBe('ready'));
  const state = view.result.current;
  if (state.status !== 'ready') throw new Error(`Not ready: got ${state.status}`);
  return state.site;
}

describe('useActiveSite', () => {
  it('starts loading', () => {
    showActiveTab('https://facebook.com/');
    const { view } = setup();
    expect(view.result.current).toEqual({ status: 'loading' });
  });

  it('is ready with no site when the focused tab is not an http page', async () => {
    showActiveTab('chrome://extensions');
    const { view } = setup();
    expect(await readySite(view)).toBeNull();
  });

  it('is ready with no site when there is no focused tab', async () => {
    showActiveTab(undefined);
    const { view } = setup();
    expect(await readySite(view)).toBeNull();
  });

  it('describes an unmonitored site', async () => {
    showActiveTab('https://www.youtube.com/watch?v=1');
    const { view } = setup();
    expect(await readySite(view)).toMatchObject({
      hostname: 'youtube.com',
      status: 'unmonitored',
      limit: null,
    });
  });

  it('describes a monitored site with its Category limit, used time and open session', async () => {
    showActiveTab('https://m.facebook.com/home');
    const { database, view } = setup();
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({ ...facebook, categoryId: category.id });
    await addLimit({ target: { kind: 'category', id: category.id }, ...softLimit });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: saoPauloAt(9),
      endedAt: saoPauloAt(9, 40),
    });
    await saveTrackingState({
      focusedTab: null,
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
      openInterval: { hostname: 'facebook.com', startedAt: saoPauloAt(17, 50) },
    });

    await waitFor(async () => {
      expect(await readySite(view)).toMatchObject({
        displayName: 'Facebook',
        status: 'monitored',
        category: { name: 'Social' },
        usedTodayMilliseconds: minutes(50),
        currentSessionMilliseconds: minutes(10),
        limit: {
          kind: 'category',
          targetName: 'Social',
          state: 'near',
          usedMilliseconds: minutes(50),
        },
      });
    });
  });

  it('updates live when an override of extra minutes is recorded', async () => {
    showActiveTab('https://facebook.com/');
    const { database, view } = setup();
    const rule = await addMonitoringRule(facebook);
    const limit = await addLimit({ target: { kind: 'rule', id: rule.id }, ...softLimit });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: saoPauloAt(9),
      endedAt: saoPauloAt(10),
    });
    await waitFor(async () => expect((await readySite(view))?.limit?.state).toBe('exhausted'));

    await recordLimitOverride({ limitId: limit.id, day: '2026-01-15', kind: 'extra-minutes' });

    await waitFor(async () => {
      expect((await readySite(view))?.limit).toMatchObject({
        allowanceMilliseconds: minutes(65),
        state: 'near',
      });
    });
  });

  it('reports a failure when stored rules are corrupted', async () => {
    showActiveTab('https://facebook.com/');
    await fakeBrowser.storage.local.set({ monitoringRules: 'broken' });
    const { view } = setup();
    await waitFor(() => expect(view.result.current.status).toBe('failed'));
  });
});
