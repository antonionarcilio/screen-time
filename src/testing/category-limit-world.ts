import { addCategory } from '@/storage/category-repository';
import { addLimit } from '@/storage/limit-repository';
import { listMonitoringRules, updateMonitoringRule } from '@/storage/monitoring-rule-repository';
import type { LimitDraft } from '@/schemas/limit';

async function requireRuleByPattern(hostnamePattern: string) {
  const rule = (await listMonitoringRules()).find(
    (found) => found.hostnamePattern === hostnamePattern,
  );
  if (!rule) throw new Error(`No monitored site ${hostnamePattern}: add it to the world first`);
  return rule;
}

/**
 * Puts the monitored site whose pattern is `hostnamePattern` into a category, or out of every
 * category when `categoryId` is undefined (the same edit the user makes in the Sites tab).
 */
export async function moveSiteToCategory(hostnamePattern: string, categoryId: string | undefined) {
  const { id, ...draft } = await requireRuleByPattern(hostnamePattern);
  const { categoryId: previous, ...withoutCategory } = draft;
  void previous;
  await updateMonitoringRule(
    id,
    categoryId === undefined ? withoutCategory : { ...draft, categoryId },
  );
}

/** Creates a category and moves the given monitored sites into it. */
export async function addCategoryWithSites(name: string, hostnamePatterns: string[]) {
  const category = await addCategory({ name, color: '#4f46e5' });
  for (const hostnamePattern of hostnamePatterns) {
    await moveSiteToCategory(hostnamePattern, category.id);
  }
  return category;
}

/** Adds a limit on a whole category. */
export function addCategoryLimit(
  categoryId: string,
  overrides: Partial<Omit<LimitDraft, 'target'>> = {},
) {
  return addLimit({
    target: { kind: 'category', id: categoryId },
    allowanceMinutes: 10,
    mode: 'soft',
    enabled: true,
    ...overrides,
  });
}
