import { translate } from '@/platform/translate';
import type { CategoryDraftProblems } from '@/schemas/category-draft-check';

export interface CategoryFormErrors {
  name?: string;
  color?: string;
  form?: string;
}

/**
 * Turns the machine-readable problems into localized messages that quote what the user typed,
 * so the error names the offending value and says what shape is expected.
 *
 * @example describeCategoryProblems({ name: 'duplicate' }, { name: 'Work', color: '#4f46e5' })
 */
export function describeCategoryProblems(
  problems: CategoryDraftProblems,
  typed: { name: string; color: string },
): CategoryFormErrors {
  const errors: CategoryFormErrors = {};
  if (problems.name) {
    const messageName = `categoriesErrorName${problems.name === 'invalid' ? 'Invalid' : 'Duplicate'}`;
    errors.name = translate(messageName, [typed.name.trim()]);
  }
  if (problems.color) errors.color = translate('categoriesErrorColorInvalid', [typed.color]);
  return errors;
}
