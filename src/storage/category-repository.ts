import {
  readLocalValue,
  writeLocalValue,
  writeLocalValues,
  onLocalValueChanged,
} from '@/platform/local-storage';
import { categoryDraftSchema, categoryListSchema, type Category } from '@/schemas/category';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import {
  enqueueLimitMutation,
  LIMITS_STORAGE_KEY,
  limitsWithoutTarget,
  listLimits,
} from './limit-store';
import { createMutationQueue } from './mutation-queue';

export const CATEGORIES_STORAGE_KEY = 'categories';

const enqueueMutation = createMutationQueue();

/** Stored categories, validated on every read. An empty store means no categories yet. */
export async function listCategories(): Promise<Category[]> {
  const stored = await readLocalValue(CATEGORIES_STORAGE_KEY);
  if (stored === undefined) return [];
  return parseOrThrow(categoryListSchema, stored, 'stored categories');
}

async function saveCategories(categories: readonly Category[]): Promise<void> {
  const validCategories = parseOrThrow(categoryListSchema, categories, 'categories to save');
  await writeLocalValue(CATEGORIES_STORAGE_KEY, validCategories);
}

function requireCategory(categories: readonly Category[], categoryId: string): Category {
  const category = categories.find((candidate) => candidate.id === categoryId);
  if (category) return category;
  const knownIds = categories.map((candidate) => candidate.id).join(', ') || '(none)';
  throw new Error(
    `Unknown category: got id ${JSON.stringify(categoryId)}, expected one of ${knownIds}`,
  );
}

/**
 * Adds a category. An empty or duplicate name or an invalid color throws an error naming the
 * offending value and the expected shape.
 *
 * @example await addCategory({ name: 'Social networks', color: '#4f46e5' })
 */
export function addCategory(draft: unknown): Promise<Category> {
  return enqueueMutation(async () => {
    const categories = await listCategories();
    const category = {
      id: crypto.randomUUID(),
      ...parseOrThrow(categoryDraftSchema, draft, 'category'),
    };
    await saveCategories([...categories, category]);
    return category;
  });
}

/** Renames or recolors a category, keeping its id (and therefore the rules assigned to it). */
export function updateCategory(categoryId: string, draft: unknown): Promise<Category> {
  return enqueueMutation(async () => {
    const categories = await listCategories();
    requireCategory(categories, categoryId);
    const updated = { id: categoryId, ...parseOrThrow(categoryDraftSchema, draft, 'category') };
    await saveCategories(categories.map((entry) => (entry.id === categoryId ? updated : entry)));
    return updated;
  });
}

/**
 * Removes a category. Rules that point to it are NOT rewritten: reports resolve a dangling
 * category id as "uncategorized" at query time, like a removed rule falls back to its hostname.
 * That keeps the delete one atomic write (no rewrite of every rule that a crash could leave half
 * done), and ids are random UUIDs so a stale reference can never match a different category later.
 * The limits that point to the category are removed in the same storage call.
 */
export function removeCategory(categoryId: string): Promise<void> {
  return enqueueMutation(async () => {
    const categories = await listCategories();
    requireCategory(categories, categoryId);
    await enqueueLimitMutation(async () => {
      const limits = limitsWithoutTarget(await listLimits(), { kind: 'category', id: categoryId });
      await writeLocalValues({
        [CATEGORIES_STORAGE_KEY]: categories.filter((entry) => entry.id !== categoryId),
        [LIMITS_STORAGE_KEY]: limits,
      });
    });
  });
}

/** Subscribes to category changes from any extension context. Returns the unsubscribe function. */
export function onCategoriesChanged(listener: () => void): () => void {
  return onLocalValueChanged(CATEGORIES_STORAGE_KEY, listener);
}
