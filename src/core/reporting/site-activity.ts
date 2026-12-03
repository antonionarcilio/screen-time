import {
  limitDayBounds,
  type LimitDayBounds,
  type UsageInterval,
  type UsageOpenInterval,
} from '../limits/limit-usage';

/**
 * Pause that separates two visits. Five minutes is long enough to ride out a short tab switch
 * or a coffee refill without splitting one trip to a site, and short enough that coming back
 * after real time away reads as a new visit (see Visit in GLOSSARY.md).
 */
export const VISIT_GAP_MILLISECONDS = 5 * 60_000;

export interface SiteActivity {
  sessionCount: number;
  visitCount: number;
  currentSessionMilliseconds: number;
}

interface SessionSpan {
  startedAt: number;
  endedAt: number;
}

export interface SiteActivityInput {
  /** Only the intervals of the one site, already resolved from its Monitoring rule. */
  intervals: readonly UsageInterval[];
  openInterval: UsageOpenInterval | null;
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  /** IANA time zone whose midnights bound the day, such as "America/Sao_Paulo". */
  timeZone: string;
}

function clipToDay(span: SessionSpan, bounds: LimitDayBounds): SessionSpan | null {
  const startedAt = Math.max(span.startedAt, bounds.start);
  const endedAt = Math.min(span.endedAt, bounds.end);
  return endedAt > startedAt ? { startedAt, endedAt } : null;
}

function listSessionsToday(input: SiteActivityInput): SessionSpan[] {
  const bounds = limitDayBounds(input.now, input.timeZone);
  // The open interval has no end yet: it lasts until "now", like in the limit usage.
  const spans: SessionSpan[] =
    input.openInterval === null
      ? [...input.intervals]
      : [...input.intervals, { startedAt: input.openInterval.startedAt, endedAt: input.now }];
  return spans.flatMap((span) => clipToDay(span, bounds) ?? []);
}

// A session that starts before the furthest end seen so far overlaps it and shares its visit.
function countVisits(sessions: readonly SessionSpan[]): number {
  const ordered = [...sessions].sort((a, b) => a.startedAt - b.startedAt);
  let visitCount = 0;
  let furthestEnd = -Infinity;
  for (const { startedAt, endedAt } of ordered) {
    if (startedAt - furthestEnd >= VISIT_GAP_MILLISECONDS) visitCount += 1;
    furthestEnd = Math.max(furthestEnd, endedAt);
  }
  return visitCount;
}

/**
 * Sessions, visits and the running session of one site today, for the popup. Intervals are
 * clipped to the local day of `now`, so one that crossed midnight counts only its part today.
 *
 * @example summarizeSiteActivity({ intervals, openInterval: null, now, timeZone: 'UTC' })
 */
export function summarizeSiteActivity(input: SiteActivityInput): SiteActivity {
  const sessions = listSessionsToday(input);
  return {
    sessionCount: sessions.length,
    visitCount: countVisits(sessions),
    currentSessionMilliseconds:
      input.openInterval === null ? 0 : Math.max(0, input.now - input.openInterval.startedAt),
  };
}
