import type { ActiveSiteDescription } from '@/core/active-site/describe-active-site';
import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import type { TodayOverview } from '@/core/reporting/today-overview';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { useActiveSite, type ActiveSiteState } from './use-active-site';
import { usePopupDay, type PopupDayState } from './use-popup-day';

/** Everything the popup draws, with the site as null when the focused tab cannot be monitored. */
export interface PopupSnapshot {
  site: ActiveSiteDescription | null;
  rules: MonitoringRule[];
  overview: TodayOverview;
  limitsOfTheDay: ActiveSiteLimit[];
}

export type PopupSnapshotState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; snapshot: PopupSnapshot };

function combine(site: ActiveSiteState, day: PopupDayState): PopupSnapshotState {
  if (site.status === 'failed') return site;
  if (day.status === 'failed') return day;
  if (site.status !== 'ready' || day.status !== 'ready') return { status: 'loading' };
  const { rules, overview, limitsOfTheDay } = day;
  return { status: 'ready', snapshot: { site: site.site, rules, overview, limitsOfTheDay } };
}

/**
 * The popup's data: the Active site card (`useActiveSite`) and the Today and Limits tabs
 * (`usePopupDay`), both live from the same stores. `readNow` and `timeZone` are injectable.
 *
 * @example const state = usePopupSnapshot(database, Date.now)
 */
export function usePopupSnapshot(
  database: ScreenTimeDatabase,
  readNow: () => number,
  timeZone: string = readLocalTimeZone(),
): PopupSnapshotState {
  const site = useActiveSite(database, readNow, timeZone);
  const day = usePopupDay(database, readNow, timeZone);
  return combine(site, day);
}
