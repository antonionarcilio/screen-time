import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LimitAdherence } from '@/core/limits/limit-adherence';
import type { SessionSummary } from '@/core/reporting/session-summary';
import type { TodayAgainstYesterday } from '@/core/reporting/today-against-yesterday';
import { onLimitOverridesChanged } from '@/storage/limit-override-repository';
import {
  queryLimitAdherence,
  querySessionSummary,
  queryTodayAgainstYesterday,
} from '@/storage/report-insights-query';
import { useLimits } from '@/ui/hooks/use-limits';
import type { ComparisonReports } from './use-comparison-reports';
import { useComparisonReports } from './use-comparison-reports';
import type { RangeReportInputs } from './use-range-report';
import { useLiveQueryValue, type LiveQueryValue } from './use-live-query-value';

/** Everything the cards below the summary read besides the range report itself. */
export interface ReportInsights {
  comparison: ComparisonReports;
  today: TodayAgainstYesterday | null;
  sessions: SessionSummary | null;
  adherence: LimitAdherence | null;
}

function valueOrNull<Value>(state: LiveQueryValue<Value>): Value | null {
  return state.status === 'ready' ? state.value : null;
}

function useOverridesVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => onLimitOverridesChanged(() => setVersion((current) => current + 1)), []);
  return version;
}

function useSessions(inputs: RangeReportInputs) {
  const { database, rules, categories, filters, range, timeZone, clock } = inputs;
  const { firstDay, lastDay } = range;
  return useLiveQueryValue(
    useCallback(
      () =>
        querySessionSummary({
          database,
          rules,
          categories,
          filters,
          range: { firstDay, lastDay },
          timeZone,
          ...clock,
        }),
      [database, rules, categories, filters, firstDay, lastDay, timeZone, clock],
    ),
  );
}

function useToday(inputs: RangeReportInputs) {
  const { database, rules, categories, filters, timeZone, clock } = inputs;
  return useLiveQueryValue(
    useCallback(
      () =>
        queryTodayAgainstYesterday({ database, rules, categories, filters, timeZone, ...clock }),
      [database, rules, categories, filters, timeZone, clock],
    ),
  );
}

function useAdherenceSource(limitsState: ReturnType<typeof useLimits>) {
  const overridesVersion = useOverridesVersion();
  // The version only exists to resubscribe when an override is written (it is not Dexie data).
  return useMemo(
    () =>
      limitsState.status === 'ready' ? { limits: limitsState.limits, overridesVersion } : null,
    [limitsState, overridesVersion],
  );
}

function useAdherence(inputs: RangeReportInputs): LiveQueryValue<LimitAdherence | null> {
  const { database, rules, categories, timeZone, clock } = inputs;
  const { lastDay } = inputs.range;
  const limitsState = useLimits();
  const source = useAdherenceSource(limitsState);
  const adherence = useLiveQueryValue(
    useCallback(async () => {
      if (source === null) return null;
      const { limits } = source;
      const query = { database, rules, categories, limits, lastDay, timeZone, ...clock };
      return queryLimitAdherence(query);
    }, [database, rules, categories, source, lastDay, timeZone, clock]),
  );
  return limitsState.status === 'loading' ? { status: 'loading' } : adherence;
}

interface InsightStates {
  comparison: ComparisonReports | null;
  today: LiveQueryValue<TodayAgainstYesterday>;
  sessions: LiveQueryValue<SessionSummary | null>;
  adherence: LiveQueryValue<LimitAdherence | null>;
}

function assemble({
  comparison,
  today,
  sessions,
  adherence,
}: InsightStates): ReportInsights | null {
  const settled = [today, sessions, adherence].every((state) => state.status !== 'loading');
  if (!settled || comparison === null) return null;
  return {
    comparison,
    today: valueOrNull(today),
    sessions: valueOrNull(sessions) ?? null,
    adherence: valueOrNull(adherence) ?? null,
  };
}

/**
 * The sessions of the range, today against yesterday, the limit adherence of the week and the
 * comparison reports, loaded once for the whole tab so each card and the AI prompt agree. Null
 * until every part has answered, so no card appears half-filled; a part that fails counts as
 * empty rather than taking the tab down.
 *
 * @example const insights = useReportInsights(inputs)
 */
export function useReportInsights(inputs: RangeReportInputs): ReportInsights | null {
  const comparison = useComparisonReports(inputs);
  const today = useToday(inputs);
  const sessions = useSessions(inputs);
  const adherence = useAdherence(inputs);
  return useMemo(
    () => assemble({ comparison, today, sessions, adherence }),
    [comparison, today, sessions, adherence],
  );
}
