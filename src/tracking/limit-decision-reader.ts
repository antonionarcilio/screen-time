import {
  applicableLimits,
  decideLimitEnforcement,
  type EnforcementDecision,
  type LimitStanding,
} from '@/core/limits/limit-enforcement';
import { isIgnoredToday, type OverrideRecord } from '@/core/limits/limit-overrides';
import { standLimit } from '@/core/limits/limit-standing';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listCategories } from '@/storage/category-repository';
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

async function readStandings(
  request: LimitDecisionRequest,
  applicable: readonly Limit[],
  context: {
    categoryIds: readonly string[];
    timeZone: string;
    overrides: readonly OverrideRecord[];
  },
): Promise<LimitStanding[]> {
  const { start, end } = limitDayBounds(request.now, context.timeZone);
  const intervals = await listIntervalsInRange(request.database, start, end);
  const { rules, openInterval, now } = request;
  const sources = { ...context, rules, intervals, openInterval, now };
  return applicable.map((limit) => standLimit(sources, limit));
}

// "Ignore for today" takes a limit out of enforcement until midnight; it is dropped here, before
// usage is even read, so the pure decision never has to know about it.
function limitsStillEnforced(
  request: LimitDecisionRequest,
  limits: readonly Limit[],
  context: { categoryIds: readonly string[]; records: readonly OverrideRecord[]; today: string },
): Limit[] {
  return applicableLimits(request.hostname, limits, request.rules, context.categoryIds).filter(
    (limit) => !isIgnoredToday(context.records, limit.id, context.today),
  );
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
  const timeZone = readLocalTimeZone();
  const today = localDayOf(request.now, timeZone);
  const categoryIds = (await listCategories()).map((category) => category.id);
  const [limits, records] = await Promise.all([listLimits(), listOverridesOfDay(today)]);
  const applicable = limitsStillEnforced(request, limits, { categoryIds, records, today });
  if (applicable.length === 0) return { decision: NOTHING_TO_ENFORCE, standings: [] };
  const standings = await readStandings(request, applicable, {
    categoryIds,
    timeZone,
    overrides: records,
  });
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
