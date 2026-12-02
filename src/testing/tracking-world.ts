import { expect, onTestFinished, vi } from 'vitest';
import type { ScreenTimeDatabase } from '@/storage/database';
import { loadSettings, updateSettings } from '@/storage/settings-repository';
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

// Changing the mode reaches the worker through a storage event.
function createObservationTools(database: ScreenTimeDatabase) {
  return {
    /** The observed buckets as stored: one row per (local day, local hour, hostname). */
    storedObservedBuckets: () => database.observedBuckets.toArray(),
    setMonitoringMode: setMonitoringModeAndSettle,
  };
}

async function setMonitoringModeAndSettle(monitoringMode: 'allowlist' | 'all') {
  await updateSettings({ monitoringMode });
  // With nothing focused there is nothing to observe, so give the worker a moment to drop its cache.
  await new Promise((resolve) => setTimeout(resolve, 50));
}

// A restarted worker has no memory: listeners are gone and registered again, session storage stays.
function createRestartableWorker(
  database: ScreenTimeDatabase,
  now: () => number,
  timeZone: string | undefined,
) {
  const readTimeZone = timeZone === undefined ? undefined : () => timeZone;
  const dependencies = { database, now, readTimeZone };
  let stop = registerTrackingListeners(dependencies);
  // `fakeBrowser.reset()` drops the listeners but not a timer a listener started (the focus
  // re-check): stopping the worker when the test ends keeps nothing running into the next test.
  onTestFinished(() => stop());
  return {
    restart() {
      stop();
      stop = registerTrackingListeners(dependencies);
    },
  };
}

/**
 * A complete tracking world for seam 1 tests: rules, fake clock, in-memory database, simulated
 * browser and the real listeners registered. Time and browser events only move when the test says so.
 * `options.timeZone` fixes the zone that keys the observed buckets (default: the machine's).
 *
 * @example const world = await createTrackingWorld(['facebook.com']); await focusOnTab(world, url)
 */
export async function createTrackingWorld(
  monitoredHostnames = ['facebook.com', 'youtube.com'],
  options: { timeZone?: string } = {},
) {
  await addMonitoredHostnames(monitoredHostnames);
  const clock = createFakeClock(START);
  const database = createMemoryScreenTimeDatabase();
  const browser = createSimulatedBrowser();
  const worker = createRestartableWorker(database, clock.now, options.timeZone);
  await waitForStoredIdleThreshold(browser);
  return {
    browser,
    clock,
    database,
    ...createObservationTools(database),
    /** The one-minute alarm fires now (time only moves when the test advances the clock). */
    fireHeartbeat: () => browser.fireAlarm(HEARTBEAT_ALARM_NAME),
    storedIntervals: () => listIntervalsInRange(database, 0, START * 2),
    restartWorker: worker.restart,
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
