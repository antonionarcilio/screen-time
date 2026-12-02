import {
  readLocalValue,
  writeLocalValue,
  writeLocalValues,
  onLocalValueChanged,
} from '@/platform/local-storage';
import {
  monitoringRuleDraftSchema,
  monitoringRuleListSchema,
  type MonitoringRule,
} from '@/schemas/monitoring-rule';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import {
  enqueueLimitMutation,
  LIMITS_STORAGE_KEY,
  limitsWithoutTarget,
  listLimits,
} from './limit-store';
import { createMutationQueue } from './mutation-queue';

export const MONITORING_RULES_STORAGE_KEY = 'monitoringRules';

const enqueueMutation = createMutationQueue();

/** Stored rules, validated on every read. An empty store means no rules yet. */
export async function listMonitoringRules(): Promise<MonitoringRule[]> {
  const stored = await readLocalValue(MONITORING_RULES_STORAGE_KEY);
  if (stored === undefined) return [];
  return parseOrThrow(monitoringRuleListSchema, stored, 'stored monitoring rules');
}

async function saveRules(rules: readonly MonitoringRule[]): Promise<void> {
  const validRules = parseOrThrow(monitoringRuleListSchema, rules, 'monitoring rules to save');
  await writeLocalValue(MONITORING_RULES_STORAGE_KEY, validRules);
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

/**
 * Removes a rule and the limits that point to it. Recorded intervals are untouched; they keep
 * their raw hostname. The rules and the limits are written in one storage call so a crash cannot
 * leave a limit pointing to a site that is gone.
 */
export function removeMonitoringRule(ruleId: string): Promise<void> {
  return enqueueMutation(async () => {
    const rules = await listMonitoringRules();
    requireRule(rules, ruleId);
    await enqueueLimitMutation(async () => {
      const limits = limitsWithoutTarget(await listLimits(), { kind: 'rule', id: ruleId });
      await writeLocalValues({
        [MONITORING_RULES_STORAGE_KEY]: rules.filter((rule) => rule.id !== ruleId),
        [LIMITS_STORAGE_KEY]: limits,
      });
    });
  });
}

/** Subscribes to rule changes from any extension context. Returns the unsubscribe function. */
export function onMonitoringRulesChanged(listener: () => void): () => void {
  return onLocalValueChanged(MONITORING_RULES_STORAGE_KEY, listener);
}
