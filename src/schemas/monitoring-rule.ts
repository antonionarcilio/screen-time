import { z } from 'zod';
import { shapeError } from './shape-error';
import { isValidHostname, normalizeHostname } from '@/core/monitoring-rules/hostname';

const HOSTNAME_PATTERN_SHAPE =
  'a hostname like "facebook.com" (letters, digits, hyphens and dots; at least two labels; no scheme, path or port)';

const hostnamePatternSchema = z
  .string({
    error: (issue) =>
      `Invalid hostname pattern: got ${JSON.stringify(issue.input)}, expected ${HOSTNAME_PATTERN_SHAPE}`,
  })
  .refine((raw) => isValidHostname(normalizeHostname(raw)), {
    error: (issue) =>
      `Invalid hostname pattern: got ${JSON.stringify(issue.input)}, expected ${HOSTNAME_PATTERN_SHAPE}`,
  })
  .transform(normalizeHostname);

const DISPLAY_NAME_SHAPE = 'a string of 1 to 80 characters';

// Refine before trimming so the error quotes exactly what the user typed, not the trimmed value.
const displayNameSchema = z
  .string({
    error: (issue) =>
      `Invalid display name: got ${JSON.stringify(issue.input)}, expected ${DISPLAY_NAME_SHAPE}`,
  })
  .refine((raw) => raw.trim().length >= 1 && raw.trim().length <= 80, {
    error: (issue) =>
      `Invalid display name: got ${JSON.stringify(issue.input)}, expected ${DISPLAY_NAME_SHAPE}`,
  })
  .transform((raw) => raw.trim());

const CATEGORY_REFERENCE_SHAPE = 'the id of a category, or no value for uncategorized';

/** What the user edits: everything about a rule except its identity. */
export const monitoringRuleDraftSchema = z.object({
  hostnamePattern: hostnamePatternSchema,
  displayName: displayNameSchema,
  enabled: z.boolean({
    error: (issue) =>
      `Invalid enabled flag: got ${JSON.stringify(issue.input)}, expected true or false`,
  }),
  // Optional so rules stored before categories existed stay valid. Not checked against the
  // category list here: a dangling id is resolved as uncategorized at query time.
  categoryId: z
    .string({ error: shapeError('category reference', CATEGORY_REFERENCE_SHAPE) })
    .min(1, { error: shapeError('category reference', CATEGORY_REFERENCE_SHAPE) })
    .optional(),
});

export const monitoringRuleSchema = monitoringRuleDraftSchema.extend({
  id: z
    .string({
      error: (issue) =>
        `Invalid rule id: got ${JSON.stringify(issue.input)}, expected a non-empty string`,
    })
    .min(1, {
      error: (issue) =>
        `Invalid rule id: got ${JSON.stringify(issue.input)}, expected a non-empty string`,
    }),
});

function collectDuplicateIssues(
  values: readonly string[],
  field: 'hostnamePattern' | 'id',
  kind: string,
  expected: string,
) {
  const seen = new Set<string>();
  const issues: { code: 'custom'; path: (string | number)[]; message: string }[] = [];
  values.forEach((value, index) => {
    const message = `Duplicate ${kind}: got ${JSON.stringify(value)}, expected ${expected}`;
    if (seen.has(value)) issues.push({ code: 'custom', path: [index, field], message });
    seen.add(value);
  });
  return issues;
}

/** A list of rules where no hostname pattern and no id appears twice. */
export const monitoringRuleListSchema = z
  .array(monitoringRuleSchema)
  .superRefine((rules, context) => {
    const patternIssues = collectDuplicateIssues(
      rules.map((rule) => rule.hostnamePattern),
      'hostnamePattern',
      'monitoring rule',
      'a hostname pattern that is not already monitored',
    );
    const idIssues = collectDuplicateIssues(
      rules.map((rule) => rule.id),
      'id',
      'rule id',
      'an id used by one rule only',
    );
    [...patternIssues, ...idIssues].forEach((issue) => context.addIssue(issue));
  });

export { hostnamePatternSchema, displayNameSchema };
export type MonitoringRule = z.infer<typeof monitoringRuleSchema>;
export type MonitoringRuleDraft = z.infer<typeof monitoringRuleDraftSchema>;
