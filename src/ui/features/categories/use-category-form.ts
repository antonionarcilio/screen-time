import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import type { Category, CategoryDraft } from '@/schemas/category';
import { checkCategoryDraft } from '@/schemas/category-draft-check';
import { describeCategoryProblems, type CategoryFormErrors } from './describe-category-problems';

export interface CategoryFormOptions {
  categories: readonly Category[];
  initialValues: { name: string; color: string };
  ignoredCategoryId?: string;
  onSubmit: (draft: CategoryDraft) => Promise<void>;
}

/** State and submit flow of the add/edit category form: validate, show field errors, or save. */
export function useCategoryForm(options: CategoryFormOptions) {
  const [name, setName] = useState(options.initialValues.name);
  const [color, setColor] = useState(options.initialValues.color);
  const [errors, setErrors] = useState<CategoryFormErrors>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    const typed = { name, color };
    const check = checkCategoryDraft(typed, options.categories, options.ignoredCategoryId);
    if (!check.success) return setErrors(describeCategoryProblems(check.problems, typed));
    try {
      await options.onSubmit(check.draft);
      setErrors({});
      setName(options.initialValues.name);
      setColor(options.initialValues.color);
    } catch (error) {
      setErrors({ form: translate('categoriesSaveFailed', [(error as Error).message]) });
    }
  }

  return { name, setName, color, setColor, errors, submit };
}
