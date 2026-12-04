import { findMatchingRule } from '../monitoring-rules/matching';
import { addDays, type LocalDayKey } from '../reporting/local-calendar';
import { startOfLocalDay } from '../reporting/time-zone-days';
import type { UsageInterval, UsageRule } from './limit-usage';

export interface UnlimitedSite {
  name: string;
  /** Mean daily time over every day of the window. */
  averageUsedMilliseconds: number;
}

export interface UnlimitedSiteInput {
  limits: readonly { target: { kind: 'rule' | 'category'; id: string }; enabled: boolean }[];
  rules: readonly (UsageRule & { displayName: string })[];
  categoryIds: readonly string[];
  intervals: readonly UsageInterval[];
  days: readonly LocalDayKey[];
  timeZone: string;
}

function isCovered(input: UnlimitedSiteInput, rule: UsageRule | undefined): boolean {
  if (rule === undefined) return false;
  return input.limits.some(
    ({ target, enabled }) =>
      enabled &&
      (target.kind === 'rule'
        ? target.id === rule.id
        : target.id === rule.categoryId && input.categoryIds.includes(target.id)),
  );
}

function totalsBySite(input: UnlimitedSiteInput, from: number, to: number) {
  const enabledRules = input.rules.map((rule) => ({ ...rule, enabled: true }));
  const totals = new Map<string, { name: string; milliseconds: number }>();
  for (const interval of input.intervals) {
    const length = Math.min(interval.endedAt, to) - Math.max(interval.startedAt, from);
    const rule = findMatchingRule(enabledRules, interval.hostname);
    if (length <= 0 || isCovered(input, rule)) continue;
    const key = rule?.id ?? interval.hostname;
    const known = totals.get(key) ?? {
      name: rule?.displayName ?? interval.hostname,
      milliseconds: 0,
    };
    totals.set(key, { ...known, milliseconds: known.milliseconds + length });
  }
  return [...totals.values()];
}

/**
 * The most used site in the window that no enabled limit covers (neither its own limit nor its
 * category's), so the adherence table can show what is left without a limit. Null when every
 * used site is covered or nothing was used.
 *
 * @example findUnlimitedSite({ limits, rules, categoryIds, intervals, days, timeZone: 'UTC' })
 */
export function findUnlimitedSite(input: UnlimitedSiteInput): UnlimitedSite | null {
  const [firstDay] = input.days;
  const lastDay = input.days[input.days.length - 1];
  if (firstDay === undefined || lastDay === undefined) return null;
  const from = startOfLocalDay(firstDay, input.timeZone);
  const to = startOfLocalDay(addDays(lastDay, 1), input.timeZone);
  const [largest] = totalsBySite(input, from, to).sort((a, b) => b.milliseconds - a.milliseconds);
  if (largest === undefined) return null;
  return { name: largest.name, averageUsedMilliseconds: largest.milliseconds / input.days.length };
}
