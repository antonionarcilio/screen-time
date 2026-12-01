import { localDayOf } from '@/core/reporting/time-zone-days';
import { recordLimitOverride } from '@/storage/limit-override-repository';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { addLimit, setLimitEnabled, updateLimit } from '@/storage/limit-repository';
import { LIMIT_ALARM_NAME } from '@/tracking/limit-enforcer';
import { WARNING_ALARM_NAME } from '@/tracking/limit-warning-badge';
import type { LimitDraft } from '@/schemas/limit';
import { createTrackingWorld, type TrackingWorld } from './tracking-world';

export const MINUTE = 60_000;

/** Adds a limit to the monitored site whose pattern is `hostnamePattern`. */
export async function addSiteLimit(
  hostnamePattern: string,
  overrides: Partial<Omit<LimitDraft, 'target'>> = {},
) {
  const rule = (await listMonitoringRules()).find(
    (found) => found.hostnamePattern === hostnamePattern,
  );
  if (!rule) throw new Error(`No monitored site ${hostnamePattern}: add it to the world first`);
  return addLimit({
    target: { kind: 'rule', id: rule.id },
    allowanceMinutes: 10,
    mode: 'soft',
    enabled: true,
    ...overrides,
  });
}

export { setLimitEnabled, updateLimit };

/** The moment the exhaustion alarm is scheduled for, or undefined when none is scheduled. */
export async function scheduledLimitAlarmTime(): Promise<number | undefined> {
  return (await fakeBrowser.alarms.get(LIMIT_ALARM_NAME))?.scheduledTime;
}

/** The moment the 80% warning alarm is scheduled for, or undefined when none is scheduled. */
export async function scheduledWarningAlarmTime(): Promise<number | undefined> {
  return (await fakeBrowser.alarms.get(WARNING_ALARM_NAME))?.scheduledTime;
}

/** The block page address a redirect must carry for a limit and the address the tab was on. */
export function expectedBlockPageUrl(limitId: string, originalAddress: string): string {
  const query = new URLSearchParams({ limit: limitId, address: originalAddress });
  return `chrome-extension://${fakeBrowser.runtime.id}/limit-blocked.html?${query.toString()}`;
}

export type LimitWorld = TrackingWorld;
export { createTrackingWorld };

/** The local day key the fake clock is on, read in UTC like the seam 1 tests pin the time zone. */
export function todayKeyOf(world: LimitWorld): string {
  return localDayOf(world.clock.now(), 'UTC');
}

/** What the block page does when the user picks an exit: records it for the world's today. */
export function takeExit(
  world: LimitWorld,
  limitId: string,
  kind: 'extra-minutes' | 'ignore-for-today',
) {
  return recordLimitOverride({ limitId, day: todayKeyOf(world), kind });
}
