import { expect, vi } from 'vitest';
import { loadSettings } from '@/storage/settings-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { listIntervalsInRange } from '@/storage/interval-repository';
import { HEARTBEAT_ALARM_NAME } from '@/tracking/heartbeat-tracking';
import { registerTrackingListeners } from '@/tracking/register-tracking-listeners';
import { createFakeClock } from './fake-clock';
import { createMemoryScreenTimeDatabase } from './memory-screen-time-database';
import { createSimulatedBrowser, type SimulatedBrowser } from './simulated-browser';

export const START = 1_700_000_000_000;
export const SECOND = 1_000;

// Registration applies the stored idle threshold asynchronously: wait so tests start settled.
async function waitForStoredIdleThreshold(browser: SimulatedBrowser) {
  const { idleThresholdSeconds } = await loadSettings();
  await vi.waitFor(() => expect(browser.idleDetectionInterval()).toBe(idleThresholdSeconds));
}

async function addMonitoredHostnames(hostnamePatterns: string[]) {
  for (const hostnamePattern of hostnamePatterns) {
    await addMonitoringRule({ hostnamePattern, displayName: hostnamePattern, enabled: true });
  }
}

/**
 * A complete tracking world for seam 1 tests: rules, fake clock, in-memory database, simulated
 * browser and the real listeners registered. Time and browser events only move when the test says so.
 *
 * @example const world = await createTrackingWorld(['facebook.com']); await focusOnTab(world, url)
 */
export async function createTrackingWorld(monitoredHostnames = ['facebook.com', 'youtube.com']) {
  await addMonitoredHostnames(monitoredHostnames);
  const clock = createFakeClock(START);
  const database = createMemoryScreenTimeDatabase();
  const browser = createSimulatedBrowser();
  const dependencies = { database, now: clock.now };
  let stop = registerTrackingListeners(dependencies);
  await waitForStoredIdleThreshold(browser);
  return {
    browser,
    clock,
    /** The one-minute alarm fires now (time only moves when the test advances the clock). */
    fireHeartbeat: () => browser.fireAlarm(HEARTBEAT_ALARM_NAME),
    storedIntervals: () => listIntervalsInRange(database, 0, START * 2),
    // A restarted worker has no memory: listeners are gone and registered again, session storage stays.
    restartWorker() {
      stop();
      stop = registerTrackingListeners(dependencies);
    },
  };
}

export type TrackingWorld = Awaited<ReturnType<typeof createTrackingWorld>>;

/** Opens a window with one active tab at `url` and gives it focus. */
export async function focusOnTab(world: TrackingWorld, url: string, audible = false) {
  const windowId = world.browser.openWindow();
  const tabId = world.browser.openTab(windowId, url, { audible });
  await world.browser.activateTab(tabId);
  await world.browser.focusWindow(windowId);
  return { windowId, tabId };
}
