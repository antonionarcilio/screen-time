import { readLocalValue, writeLocalValue, onLocalValueChanged } from '@/platform/local-storage';
import {
  monitoringRuleDraftSchema,
  monitoringRuleListSchema,
  type MonitoringRule,
} from '@/schemas/monitoring-rule';
import { parseOrThrow } from '@/schemas/parse-or-throw';

const STORAGE_KEY = 'monitoringRules';

// Read-modify-write on one storage key is not atomic: serialize mutations so two quick clicks
// cannot overwrite each other. A failed mutation must not block the ones queued after it.
let pendingMutation: Promise<unknown> = Promise.resolve();

function enqueueMutation<Result>(mutation: () => Promise<Result>): Promise<Result> {
  const result = pendingMutation.then(mutation);
  pendingMutation = result.catch(() => undefined);
  return result;
}

/** Stored rules, validated on every read. An empty store means no rules yet. */
export async function listMonitoringRules(): Promise<MonitoringRule[]> {
  const stored = await readLocalValue(STORAGE_KEY);
  if (stored === undefined) return [];
  return parseOrThrow(monitoringRuleListSchema, stored, 'stored monitoring rules');
}

async function saveRules(rules: readonly MonitoringRule[]): Promise<void> {
  const validRules = parseOrThrow(monitoringRuleListSchema, rules, 'monitoring rules to save');
  await writeLocalValue(STORAGE_KEY, validRules);
}

function requireRule(rules: readonly MonitoringRule[], ruleId: string): MonitoringRule {
  const rule = rules.find((candidate) => candidate.id === ruleId);
  if (rule) return rule;
  const knownIds = rules.map((candidate) => candidate.id).join(', ') || '(none)';
  throw new Error(
    `Unknown monitoring rule: got id ${JSON.stringify(ruleId)}, expected one of ${knownIds}`,
  );
}

/**
 * Adds a rule. The hostname is normalized; an invalid or duplicate rule throws an error naming
 * the offending value and the expected shape.
 *
 * @example await addMonitoringRule({ hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true })
 */
export function addMonitoringRule(draft: unknown): Promise<MonitoringRule> {
  return enqueueMutation(async () => {
    const rules = await listMonitoringRules();
    const rule = {
      id: crypto.randomUUID(),
      ...parseOrThrow(monitoringRuleDraftSchema, draft, 'monitoring rule'),
    };
    await saveRules([...rules, rule]);
    return rule;
  });
}

/** Replaces the editable fields of an existing rule, keeping its id. */
export function updateMonitoringRule(ruleId: string, draft: unknown): Promise<MonitoringRule> {
  return enqueueMutation(async () => {
    const rules = await listMonitoringRules();
    requireRule(rules, ruleId);
    const changes = parseOrThrow(monitoringRuleDraftSchema, draft, 'monitoring rule');
    const updated = { id: ruleId, ...changes };
    await saveRules(rules.map((rule) => (rule.id === ruleId ? updated : rule)));
    return updated;
  });
}

/** Pauses or resumes a rule without deleting it. */
export function setMonitoringRuleEnabled(
  ruleId: string,
  enabled: boolean,
): Promise<MonitoringRule> {
  return enqueueMutation(async () => {
    const rules = await listMonitoringRules();
    const updated = { ...requireRule(rules, ruleId), enabled };
    await saveRules(rules.map((rule) => (rule.id === ruleId ? updated : rule)));
    return updated;
  });
}

/** Removes a rule. Recorded intervals are untouched; they keep their raw hostname. */
export function removeMonitoringRule(ruleId: string): Promise<void> {
  return enqueueMutation(async () => {
    const rules = await listMonitoringRules();
    requireRule(rules, ruleId);
    await saveRules(rules.filter((rule) => rule.id !== ruleId));
  });
}

/** Subscribes to rule changes from any extension context. Returns the unsubscribe function. */
export function onMonitoringRulesChanged(listener: () => void): () => void {
  return onLocalValueChanged(STORAGE_KEY, listener);
}
