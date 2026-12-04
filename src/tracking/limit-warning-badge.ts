import {
  effectiveAllowanceMilliseconds,
  type LimitStanding,
} from '@/core/limits/limit-enforcement';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { limitWarning, warningStartsAt, type WarningInput } from '@/core/limits/limit-warning';
import { clearAlarm, onAlarmFired, scheduleOneShotAlarm } from '@/platform/alarms';
import { clearBadge, showBadge } from '@/platform/action-badge';
import { readLocalTimeZone } from '@/platform/time-zone';
import { onTabActivated, onTabNavigated } from '@/platform/tabs';
import { onWindowFocusChanged } from '@/platform/windows';
import { listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { onLimitsChanged } from '@/storage/limit-repository';
import { loadTrackingState } from '@/storage/tracking-state-repository';
import { HEARTBEAT_ALARM_NAME } from './heartbeat-tracking';
import { readLimitAssessment } from './limit-decision-reader';
import { LIMIT_ALARM_NAME } from './limit-enforcer';
import type { SessionTracker, SessionTrackerDependencies } from './session-tracker';

export const WARNING_ALARM_NAME = 'screenTimeLimitWarning';

// Amber, clearly apart from the default badge colours and readable with the browser's own text colour.
export const WARNING_BADGE_COLOR = '#f59e0b';

function warningInputOf(standing: LimitStanding): WarningInput {
  return {
    usageMilliseconds: standing.usageMilliseconds,
    allowanceMilliseconds: effectiveAllowanceMilliseconds(standing),
    enabled: standing.limit.enabled,
    warningMinutes: standing.limit.warningMinutes,
  };
}

// The badge text is the used percent ("85%"): the closest limit decides when several apply.
function highestPercentUsed(standings: readonly LimitStanding[]): number | null {
  const percents = standings.map((standing) => limitWarning(warningInputOf(standing))?.percentUsed);
  const reached = percents.filter((percent): percent is number => percent !== undefined);
  return reached.length === 0 ? null : Math.max(...reached);
}

function earliestWarningStart(standings: readonly LimitStanding[], now: number): number | null {
  const starts = standings.map((standing) => warningStartsAt(warningInputOf(standing), now));
  const pending = starts.filter((start): start is number => start !== null);
  return pending.length === 0 ? null : Math.min(...pending);
}

/**
 * When the badge next has to change on its own while the user stays on the site: the moment the
 * warning mark (80% or the chosen minutes left) is crossed, or midnight when a warning is showing (usage restarts from zero). Null when
 * nothing will change. The alarm only fires slightly late (about 30 seconds), never early.
 */
function nextBadgeChange(
  standings: readonly LimitStanding[],
  shown: boolean,
  now: number,
): number | null {
  if (shown) return limitDayBounds(now, readLocalTimeZone()).end;
  const start = earliestWarningStart(standings, now);
  if (start === null) return null;
  return start < limitDayBounds(now, readLocalTimeZone()).end ? start : null;
}

async function clearWarning(): Promise<void> {
  await clearBadge();
  await clearAlarm(WARNING_ALARM_NAME);
}

async function applyWarning(standings: readonly LimitStanding[], now: number, counting: boolean) {
  const percent = highestPercentUsed(standings);
  if (percent === null) await clearBadge();
  else await showBadge(`${percent}%`, WARNING_BADGE_COLOR);
  // Time only accrues while an interval is open: with none (idle, locked) the 80% mark cannot be crossed.
  const when = counting ? nextBadgeChange(standings, percent !== null, now) : null;
  if (when === null) return clearAlarm(WARNING_ALARM_NAME);
  await scheduleOneShotAlarm(WARNING_ALARM_NAME, when);
}

/**
 * Brings the icon badge in line with the focused site: the used percent in a warning colour when an
 * enabled limit of that site is at or above 80% of its effective allowance and not exhausted;
 * cleared otherwise (no focus, an unmonitored or unlimited site, a paused, exhausted or raised
 * limit, a new day). Also schedules the one-shot alarm for the next change.
 *
 * @example await refreshLimitWarning(database, Date.now())
 */
export async function refreshLimitWarning(
  database: SessionTrackerDependencies['database'],
  now: number,
): Promise<void> {
  const { focusedTab, openInterval } = await loadTrackingState();
  const hostname = focusedTab?.monitoredHostname;
  if (!hostname) return clearWarning();
  const rules = await listMonitoringRules();
  const { decision, standings } = await readLimitAssessment({
    database,
    hostname,
    rules,
    openInterval,
    now,
  });
  // An exhausted limit is blocked by the enforcement: no warning on top of it.
  if (decision.action === 'block') return clearWarning();
  await applyWarning(standings, now, openInterval !== null);
}

/**
 * Warns on the extension icon when the focused site reaches 80% of a limit. Recomputed behind the
 * tracker's own queue (so the focus state it reads is already up to date) on tab activation and
 * navigation, window focus, the heartbeat, changed limits, the exhaustion alarm and its own alarm
 * for the 80% instant. Heartbeat is the backstop for a late or missed alarm (alarms fire up to
 * about 30 seconds late). A change of monitoring rules is picked up by the next heartbeat.
 * Returns the unsubscribe functions.
 *
 * @example const stops = registerLimitWarning(tracker, dependencies)
 */
export function registerLimitWarning(
  tracker: SessionTracker,
  dependencies: SessionTrackerDependencies,
): Array<() => void> {
  const refresh = () =>
    tracker.track(async () => {
      await refreshLimitWarning(dependencies.database, dependencies.now());
      return null;
    });
  return [
    onTabActivated(refresh),
    onTabNavigated(refresh),
    onWindowFocusChanged(refresh),
    onLimitsChanged(refresh),
    onAlarmFired(WARNING_ALARM_NAME, refresh),
    onAlarmFired(LIMIT_ALARM_NAME, refresh),
    onAlarmFired(HEARTBEAT_ALARM_NAME, refresh),
  ];
}
