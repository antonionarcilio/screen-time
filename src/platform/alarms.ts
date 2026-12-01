import { browser } from 'wxt/browser';

/**
 * Makes sure a repeating alarm exists, without touching one that is already scheduled. Creating an
 * alarm with an existing name restarts its countdown, so recreating it on every worker start would
 * postpone it forever when the worker wakes up more often than the period.
 *
 * @example await ensurePeriodicAlarm('heartbeat', 1)
 */
export async function ensurePeriodicAlarm(name: string, periodInMinutes: number): Promise<void> {
  if (await browser.alarms.get(name)) return;
  await browser.alarms.create(name, { periodInMinutes });
}

/**
 * Calls `listener` whenever the alarm called `name` fires. Returns the unsubscribe function.
 *
 * @example const stop = onAlarmFired('heartbeat', () => console.log('tick'))
 */
export function onAlarmFired(name: string, listener: () => void | Promise<void>): () => void {
  const onAlarm = (alarm: { name: string }) => {
    if (alarm.name === name) return listener();
  };
  browser.alarms.onAlarm.addListener(onAlarm);
  return () => browser.alarms.onAlarm.removeListener(onAlarm);
}
