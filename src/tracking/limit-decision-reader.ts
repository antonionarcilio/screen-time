import {
  applicableSiteLimits,
  decideLimitEnforcement,
  type EnforcementDecision,
  type LimitStanding,
} from '@/core/limits/limit-enforcement';
import { limitDayBounds, usageTodayForLimit } from '@/core/limits/limit-usage';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { StoredInterval } from '@/schemas/interval';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listIntervalsInRange } from '@/storage/interval-repository';
import { listLimits } from '@/storage/limit-repository';

export interface LimitDecisionRequest {
  database: ScreenTimeDatabase;
  hostname: string;
  rules: readonly MonitoringRule[];
  /** The interval in progress, so the time running right now counts toward the usage. */
  openInterval: OpenInterval | null;
  now: number;
}

const NOTHING_TO_ENFORCE: EnforcementDecision = { action: 'allow', exhaustsAt: null };

// Extension point: soft overrides (a later issue) will read the minutes granted today per limit.
const EXTRA_MINUTES_GRANTED_TODAY = 0;

function standingOf(
  request: LimitDecisionRequest,
  limit: Limit,
  intervals: readonly StoredInterval[],
  timeZone: string,
): LimitStanding {
  return {
    limit,
    // Site limits resolve through the rule alone; category ids join in with category limits.
    usageMilliseconds: usageTodayForLimit({
      limit,
      rules: request.rules,
      categoryIds: [],
      intervals,
      openInterval: request.openInterval,
      now: request.now,
      timeZone,
    }),
    extraMinutes: EXTRA_MINUTES_GRANTED_TODAY,
  };
}

async function readStandings(
  request: LimitDecisionRequest,
  applicable: readonly Limit[],
  timeZone: string,
): Promise<LimitStanding[]> {
  const { start, end } = limitDayBounds(request.now, timeZone);
  const intervals = await listIntervalsInRange(request.database, start, end);
  return applicable.map((limit) => standingOf(request, limit, intervals, timeZone));
}

/** The decision plus the standings it was taken from, so callers can show how close each limit is. */
export interface LimitAssessment {
  decision: EnforcementDecision;
  /** Usage and extra minutes of every enabled limit that applies; empty when none does. */
  standings: LimitStanding[];
}

/**
 * Reads the limits and today's usage that apply to a hostname and decides whether it is blocked
 * now, returning the standings behind the decision too (the warning at 80% needs them). Reads
 * storage fresh each time (limits change from the options page) but skips the interval query when
 * the hostname has no enabled limit.
 *
 * @example const { decision, standings } = await readLimitAssessment({ database, hostname, rules, openInterval, now })
 */
export async function readLimitAssessment(request: LimitDecisionRequest): Promise<LimitAssessment> {
  const applicable = applicableSiteLimits(request.hostname, await listLimits(), request.rules);
  if (applicable.length === 0) return { decision: NOTHING_TO_ENFORCE, standings: [] };
  const timeZone = readLocalTimeZone();
  const standings = await readStandings(request, applicable, timeZone);
  return { decision: decideLimitEnforcement({ standings, now: request.now, timeZone }), standings };
}

/**
 * Whether a hostname is blocked now, and when it would run out otherwise.
 *
 * @example const decision = await readLimitDecision({ database, hostname, rules, openInterval, now })
 */
export async function readLimitDecision(
  request: LimitDecisionRequest,
): Promise<EnforcementDecision> {
  return (await readLimitAssessment(request)).decision;
}
