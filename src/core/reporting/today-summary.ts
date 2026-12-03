import { findMatchingRule } from '@/core/monitoring-rules/matching';
import { limitDayBounds } from '../limits/limit-usage';

export interface DayBounds {
  /** Local midnight that opens the day, epoch milliseconds. */
  start: number;
  /** Local midnight that opens the next day (exclusive), epoch milliseconds. */
  end: number;
}

export interface SummarizedInterval {
  hostname: string;
  startedAt: number;
  endedAt: number;
}

export interface SummarizedOpenInterval {
  hostname: string;
  startedAt: number;
}

export interface SummarizedRule {
  hostnamePattern: string;
  displayName: string;
}

export interface TodaySite {
  hostname: string;
  /** The matching rule's display name, or the raw hostname when no rule matches (anymore). */
  displayName: string;
  durationMilliseconds: number;
  /** Fraction of the day's total, 0 to 1. */
  share: number;
}

export interface TodaySummary {
  totalMilliseconds: number;
  /** The longest sites first, limited to the requested count; shares are relative to the total of all sites. */
  sites: TodaySite[];
}

export interface TodaySummaryInput {
  intervals: readonly SummarizedInterval[];
  openInterval: SummarizedOpenInterval | null;
  rules: readonly SummarizedRule[];
  /** Epoch milliseconds; passed in because the core never reads the clock. */
  now: number;
  topSiteLimit: number;
  /** IANA time zone whose midnights bound the day; the machine's own when omitted. */
  timeZone?: string;
}

function requireInteger(label: string, value: number): void {
  if (Number.isInteger(value)) return;
  throw new Error(`Invalid ${label}: got ${value}, expected an integer`);
}

/**
 * The local-time-zone day that contains `now`. Built from calendar fields instead of adding 24h so
 * a daylight-saving day of 23 or 25 hours still ends at the next local midnight.
 *
 * @example localDayBounds(Date.now()) // { start: <today 00:00>, end: <tomorrow 00:00> }
 */
export function localDayBounds(now: number): DayBounds {
  requireInteger('current time', now);
  const date = new Date(now);
  const [year, month, day] = [date.getFullYear(), date.getMonth(), date.getDate()];
  return {
    start: new Date(year, month, day).getTime(),
    end: new Date(year, month, day + 1).getTime(),
  };
}

function clippedDuration(startedAt: number, endedAt: number, bounds: DayBounds): number {
  const clippedStart = Math.max(startedAt, bounds.start);
  const clippedEnd = Math.min(endedAt, bounds.end);
  return Math.max(0, clippedEnd - clippedStart);
}

function sumByHostname(input: TodaySummaryInput, bounds: DayBounds): Map<string, number> {
  const spans: SummarizedInterval[] = [...input.intervals];
  // The open interval has no end yet: it lasts until "now", so the figures grow while it runs.
  if (input.openInterval) spans.push({ ...input.openInterval, endedAt: input.now });
  const totals = new Map<string, number>();
  spans.forEach((span) => {
    const duration = clippedDuration(span.startedAt, span.endedAt, bounds);
    if (duration > 0) totals.set(span.hostname, (totals.get(span.hostname) ?? 0) + duration);
  });
  return totals;
}

// Disabled rules still name their history: pausing a rule must not rename its past time.
function resolveDisplayName(rules: readonly SummarizedRule[], hostname: string): string {
  const matching = findMatchingRule(
    rules.map((rule) => ({ ...rule, enabled: true })),
    hostname,
  );
  return matching?.displayName ?? hostname;
}

function dayBoundsOf(input: TodaySummaryInput): DayBounds {
  if (input.timeZone === undefined) return localDayBounds(input.now);
  return limitDayBounds(input.now, input.timeZone);
}

/**
 * Today's total and top sites from stored intervals plus the interval in progress. Intervals
 * crossing local midnight count only the part inside today. Rule and display name resolve here, at
 * query time, so editing or removing a rule regroups history with no migration.
 *
 * @example summarizeToday({ intervals, openInterval: null, rules, now: Date.now(), topSiteLimit: 5 })
 */
export function summarizeToday(input: TodaySummaryInput): TodaySummary {
  requireInteger('top site limit', input.topSiteLimit);
  const totals = sumByHostname(input, dayBoundsOf(input));
  const totalMilliseconds = [...totals.values()].reduce((sum, duration) => sum + duration, 0);
  const sites = [...totals.entries()]
    .map(([hostname, durationMilliseconds]) => ({
      hostname,
      displayName: resolveDisplayName(input.rules, hostname),
      durationMilliseconds,
      share: durationMilliseconds / totalMilliseconds,
    }))
    .sort(
      (a, b) =>
        b.durationMilliseconds - a.durationMilliseconds || a.hostname.localeCompare(b.hostname),
    )
    .slice(0, input.topSiteLimit);
  return { totalMilliseconds, sites };
}
