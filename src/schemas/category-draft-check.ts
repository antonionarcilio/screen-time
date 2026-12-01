import {
  categoryNameKey,
  categoryColorSchema,
  categoryDraftSchema,
  categoryNameSchema,
} from './category';
import type { Category, CategoryDraft } from './category';

export interface CategoryDraftProblems {
  name?: 'invalid' | 'duplicate';
  color?: 'invalid';
}

export type CategoryDraftCheck =
  { success: true; draft: CategoryDraft } | { success: false; problems: CategoryDraftProblems };

function findNameProblem(
  rawName: string,
  categories: readonly Category[],
  ignoredCategoryId: string | undefined,
): CategoryDraftProblems['name'] {
  if (!categoryNameSchema.safeParse(rawName).success) return 'invalid';
  const key = categoryNameKey(rawName);
  const taken = categories.some(
    (category) => category.id !== ignoredCategoryId && categoryNameKey(category.name) === key,
  );
  return taken ? 'duplicate' : undefined;
}

/**
 * Says which field of what the user typed is wrong and why. The UI maps these codes to localized
 * messages; the repository still enforces the same rules by throwing, so a stale form can never
 * corrupt the stored list.
 *
 * @example checkCategoryDraft({ name: 'Work', color: '#4f46e5' }, categories)
 */
export function checkCategoryDraft(
  input: { name: string; color: string },
  categories: readonly Category[],
  ignoredCategoryId?: string,
): CategoryDraftCheck {
  const problems: CategoryDraftProblems = {};
  const nameProblem = findNameProblem(input.name, categories, ignoredCategoryId);
  if (nameProblem) problems.name = nameProblem;
  if (!categoryColorSchema.safeParse(input.color).success) problems.color = 'invalid';
  if (Object.keys(problems).length > 0) return { success: false, problems };
  return { success: true, draft: categoryDraftSchema.parse(input) };
}
