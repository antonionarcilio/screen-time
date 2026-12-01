import {
  applicableLimits,
  decideLimitEnforcement,
  effectiveAllowanceMilliseconds,
  type EnforcementDecision,
  type LimitStanding,
} from '@/core/limits/limit-enforcement';
import {
  exhaustionInstantToday,
  limitDayBounds,
  usageTodayForLimit,
  type LimitUsageInput,
} from '@/core/limits/limit-usage';
import { readLocalTimeZone } from '@/platform/time-zone';
import type { StoredInterval } from '@/schemas/interval';
import type { Limit } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { OpenInterval } from '@/schemas/tracking-state';
import type { ScreenTimeDatabase } from '@/storage/database';
import { listCategories } from '@/storage/category-repository';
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

interface UsageSources {
  request: LimitDecisionRequest;
  intervals: readonly StoredInterval[];
  categoryIds: readonly string[];
  timeZone: string;
}

function standingOf(sources: UsageSources, limit: Limit): LimitStanding {
  const { request } = sources;
  const usageInput: LimitUsageInput = {
    limit,
    rules: request.rules,
    categoryIds: sources.categoryIds,
    intervals: sources.intervals,
    openInterval: request.openInterval,
    now: request.now,
    timeZone: sources.timeZone,
  };
  const standing = {
    limit,
    usageMilliseconds: usageTodayForLimit(usageInput),
    extraMinutes: EXTRA_MINUTES_GRANTED_TODAY,
    exhaustedAt: null,
  };
  const allowance = effectiveAllowanceMilliseconds(standing);
  return { ...standing, exhaustedAt: exhaustionInstantToday(usageInput, allowance) };
}

async function readStandings(
  request: LimitDecisionRequest,
  applicable: readonly Limit[],
  categoryIds: readonly string[],
  timeZone: string,
): Promise<LimitStanding[]> {
  const { start, end } = limitDayBounds(request.now, timeZone);
  const intervals = await listIntervalsInRange(request.database, start, end);
  const sources = { request, intervals, categoryIds, timeZone };
  return applicable.map((limit) => standingOf(sources, limit));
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
  const categoryIds = (await listCategories()).map((category) => category.id);
  const limits = await listLimits();
  const applicable = applicableLimits(request.hostname, limits, request.rules, categoryIds);
  if (applicable.length === 0) return NOTHING_TO_ENFORCE;
  const timeZone = readLocalTimeZone();
  const standings = await readStandings(request, applicable, categoryIds, timeZone);
  return decideLimitEnforcement({ standings, now: request.now, timeZone });
}
