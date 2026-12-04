import { isHostnameOwnedByRule } from '@/core/monitoring-rules/rule-history-ownership';
import type { ScreenTimeDatabase } from './database';
import { listMonitoringRules, removeMonitoringRule } from './monitoring-rule-repository';

export interface SiteRemovalOptions {
  /** True keeps the recorded intervals for the reports; false deletes them with the rule. */
  keepHistory: boolean;
}

/**
 * Removes a monitored site: the rule and its limits go in one storage write (see
 * `removeMonitoringRule`), then, unless `keepHistory`, the intervals of its hostname and
 * subdomains are deleted in one database transaction. Rules live in extension storage and
 * intervals in IndexedDB, so the two cannot share a transaction; the rule goes first, so an
 * interruption leaves the history behind (nothing lost) rather than a rule without its history.
 * A subdomain with its own, more specific rule keeps its intervals.
 *
 * @example await removeMonitoredSite(database, rule.id, { keepHistory: false })
 */
export async function removeMonitoredSite(
  database: ScreenTimeDatabase,
  ruleId: string,
  options: SiteRemovalOptions,
): Promise<void> {
  const rules = await listMonitoringRules();
  const rule = rules.find((candidate) => candidate.id === ruleId);
  await removeMonitoringRule(ruleId);
  if (options.keepHistory || rule === undefined) return;
  const otherRules = rules.filter((candidate) => candidate.id !== ruleId);
  await database.intervals
    .filter((interval) => isHostnameOwnedByRule(interval.hostname, rule, otherRules))
    .delete();
}
