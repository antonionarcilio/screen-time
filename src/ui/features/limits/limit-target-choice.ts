import type { Category } from '@/schemas/category';
import type { LimitTarget } from '@/schemas/limit';
import type { MonitoringRule } from '@/schemas/monitoring-rule';

export interface TargetOption {
  /** Select value: "rule:<id>" or "category:<id>". */
  value: string;
  label: string;
}

/** The select value of a target; '' means nothing picked yet. */
export function encodeTargetChoice(target: LimitTarget | null): string {
  return target === null ? '' : `${target.kind}:${target.id}`;
}

/** Back from a select value to a target; '' or anything unrecognized means nothing picked. */
export function decodeTargetChoice(choice: string): LimitTarget | null {
  const separator = choice.indexOf(':');
  const kind = choice.slice(0, separator);
  const id = choice.slice(separator + 1);
  if (separator < 1 || id === '' || (kind !== 'rule' && kind !== 'category')) return null;
  return { kind, id };
}

/** Only sites that are monitored can have a limit, so the picker is built from the rules. */
export function listSiteOptions(rules: readonly MonitoringRule[]): TargetOption[] {
  return rules.map((rule) => ({
    value: encodeTargetChoice({ kind: 'rule', id: rule.id }),
    label: `${rule.displayName} (${rule.hostnamePattern})`,
  }));
}

export function listCategoryOptions(categories: readonly Category[]): TargetOption[] {
  return categories.map((category) => ({
    value: encodeTargetChoice({ kind: 'category', id: category.id }),
    label: category.name,
  }));
}

/** The current name of a limit's target, or undefined when it no longer exists. */
export function findTargetName(
  target: LimitTarget,
  rules: readonly MonitoringRule[],
  categories: readonly Category[],
): string | undefined {
  if (target.kind === 'rule') return rules.find((rule) => rule.id === target.id)?.displayName;
  return categories.find((category) => category.id === target.id)?.name;
}
