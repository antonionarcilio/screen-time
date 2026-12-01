import { z } from 'zod';
import { shapeError } from './shape-error';

const NAME_SHAPE = 'a string of 1 to 40 characters';
const COLOR_SHAPE = 'a hex color like "#4f46e5" (hash followed by 6 hex digits)';
const MAXIMUM_NAME_LENGTH = 40;
const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

// Refine before trimming so the error quotes exactly what the user typed, not the trimmed value.
export const categoryNameSchema = z
  .string({ error: shapeError('category name', NAME_SHAPE) })
  .refine((raw) => raw.trim().length >= 1 && raw.trim().length <= MAXIMUM_NAME_LENGTH, {
    error: shapeError('category name', NAME_SHAPE),
  })
  .transform((raw) => raw.trim());

// Lowercased so the same color typed two ways is stored one way.
export const categoryColorSchema = z
  .string({ error: shapeError('category color', COLOR_SHAPE) })
  .regex(HEX_COLOR_PATTERN, { error: shapeError('category color', COLOR_SHAPE) })
  .transform((raw) => raw.toLowerCase());

/** What the user edits: everything about a category except its identity. */
export const categoryDraftSchema = z.object({
  name: categoryNameSchema,
  color: categoryColorSchema,
});

export const categorySchema = categoryDraftSchema.extend({
  id: z
    .string({ error: shapeError('category id', 'a non-empty string') })
    .min(1, { error: shapeError('category id', 'a non-empty string') }),
});

/** Names are compared ignoring case, so "Work" and "work" are the same category to the user. */
export function categoryNameKey(name: string): string {
  return name.trim().toLowerCase();
}

function collectDuplicateIssues(values: readonly string[], kind: string, expected: string) {
  const seen = new Set<string>();
  const issues: { code: 'custom'; path: (string | number)[]; message: string }[] = [];
  values.forEach((value, index) => {
    const message = `Duplicate ${kind}: got ${JSON.stringify(value)}, expected ${expected}`;
    if (seen.has(value)) issues.push({ code: 'custom', path: [index, 'name'], message });
    seen.add(value);
  });
  return issues;
}

/** A list of categories where no name (ignoring case) and no id appears twice. */
export const categoryListSchema = z.array(categorySchema).superRefine((categories, context) => {
  const nameIssues = collectDuplicateIssues(
    categories.map((category) => categoryNameKey(category.name)),
    'category name',
    'a name that is not already used by another category',
  );
  const idIssues = collectDuplicateIssues(
    categories.map((category) => category.id),
    'category id',
    'an id used by one category only',
  );
  [...nameIssues, ...idIssues].forEach((issue) => context.addIssue(issue));
});

export type Category = z.infer<typeof categorySchema>;
export type CategoryDraft = z.infer<typeof categoryDraftSchema>;
