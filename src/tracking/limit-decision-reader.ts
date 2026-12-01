import {
  applicableSiteLimits,
  decideLimitEnforcement,
  type EnforcementDecision,
  type LimitStanding,
} from '@/core/limits/limit-enforcement';
import {
  extraMinutesGrantedToday,
  isIgnoredToday,
  type OverrideRecord,
} from '@/core/limits/limit-overrides';
import { limitDayBounds, usageTodayForLimit } from '@/core/limits/limit-usage';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { StoredInterval } from '@/schemas/interval';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listIntervalsInRange } from '@/storage/interval-repository';
import { listLimits } from '@/storage/limit-repository';
import { listOverridesOfDay } from '@/storage/limit-override-repository';

export interface LimitDecisionRequest {
  database: ScreenTimeDatabase;
  hostname: string;
  rules: readonly MonitoringRule[];
  /** The interval in progress, so the time running right now counts toward the usage. */
  openInterval: OpenInterval | null;
  now: number;
}

const NOTHING_TO_ENFORCE: EnforcementDecision = { action: 'allow', exhaustsAt: null };

function standingOf(
  request: LimitDecisionRequest,
  limit: Limit,
  intervals: readonly StoredInterval[],
  context: { timeZone: string; overrides: readonly OverrideRecord[] },
): LimitStanding {
  const { timeZone, overrides } = context;
  const { rules, openInterval, now } = request;
  // Site limits resolve through the rule alone; category ids join in with category limits.
  const usageInput = { limit, rules, categoryIds: [], intervals, openInterval, now, timeZone };
  return {
    limit,
    usageMilliseconds: usageTodayForLimit(usageInput),
    extraMinutes: extraMinutesGrantedToday(overrides, limit, localDayOf(now, timeZone)),
  };
}

async function readStandings(
  request: LimitDecisionRequest,
  applicable: readonly Limit[],
  context: { timeZone: string; overrides: readonly OverrideRecord[] },
): Promise<LimitStanding[]> {
  const { start, end } = limitDayBounds(request.now, context.timeZone);
  const intervals = await listIntervalsInRange(request.database, start, end);
  return applicable.map((limit) => standingOf(request, limit, intervals, context));
}

// "Ignore for today" takes a limit out of enforcement until midnight; it is dropped here, before
// usage is even read, so the pure decision never has to know about it.
function limitsStillEnforced(
  request: LimitDecisionRequest,
  limits: readonly Limit[],
  overrides: { records: readonly OverrideRecord[]; today: string },
): Limit[] {
  return applicableSiteLimits(request.hostname, limits, request.rules).filter(
    (limit) => !isIgnoredToday(overrides.records, limit.id, overrides.today),
  );
}

/**
 * Reads the limits and today's usage that apply to a hostname and decides whether it is blocked
 * now, and when it would run out otherwise. Reads storage fresh each time (limits change from the
 * options page) but skips the interval query when the hostname has no enabled limit.
 *
 * @example const decision = await readLimitDecision({ database, hostname, rules, openInterval, now })
 */
export async function readLimitDecision(
  request: LimitDecisionRequest,
): Promise<EnforcementDecision> {
  const timeZone = readLocalTimeZone();
  const today = localDayOf(request.now, timeZone);
  const [limits, records] = await Promise.all([listLimits(), listOverridesOfDay(today)]);
  const applicable = limitsStillEnforced(request, limits, { records, today });
  if (applicable.length === 0) return NOTHING_TO_ENFORCE;
  const standings = await readStandings(request, applicable, { timeZone, overrides: records });
  return decideLimitEnforcement({ standings, now: request.now, timeZone });
}
