import { z } from 'zod';
import { shapeError } from './shape-error';

export const MINIMUM_ALLOWANCE_MINUTES = 1;
export const MAXIMUM_ALLOWANCE_MINUTES = 1440;
export const MINIMUM_EXTRA_MINUTES = 1;
export const MAXIMUM_EXTRA_MINUTES = 120;
export const DEFAULT_EXTRA_MINUTES = 5;
export const MINIMUM_WARNING_MINUTES = 1;
export const MAXIMUM_WARNING_MINUTES = 1440;
export const DEFAULT_WARNING_MINUTES = 5;

const ALLOWANCE_SHAPE = `a whole number of minutes from ${MINIMUM_ALLOWANCE_MINUTES} to ${MAXIMUM_ALLOWANCE_MINUTES}`;
const EXTRA_SHAPE = `a whole number of minutes from ${MINIMUM_EXTRA_MINUTES} to ${MAXIMUM_EXTRA_MINUTES}`;
const WARNING_SHAPE = `a whole number of minutes from ${MINIMUM_WARNING_MINUTES} to ${MAXIMUM_WARNING_MINUTES}`;
const TARGET_ID_SHAPE = 'a non-empty string with the id of a monitoring rule or a category';

function wholeMinutes(label: string, shape: string, minimum: number, maximum: number) {
  const error = shapeError(label, shape);
  return z.number({ error }).int({ error }).min(minimum, { error }).max(maximum, { error });
}

export const allowanceMinutesSchema = wholeMinutes(
  'daily allowance',
  ALLOWANCE_SHAPE,
  MINIMUM_ALLOWANCE_MINUTES,
  MAXIMUM_ALLOWANCE_MINUTES,
);

export const extraMinutesSchema = wholeMinutes(
  'extra minutes',
  EXTRA_SHAPE,
  MINIMUM_EXTRA_MINUTES,
  MAXIMUM_EXTRA_MINUTES,
);

export const warningMinutesSchema = wholeMinutes(
  'warning minutes',
  WARNING_SHAPE,
  MINIMUM_WARNING_MINUTES,
  MAXIMUM_WARNING_MINUTES,
);

export const limitTargetSchema = z.object({
  kind: z.enum(['rule', 'category'], {
    error: shapeError('limit target kind', '"rule" or "category"'),
  }),
  id: z
    .string({ error: shapeError('limit target id', TARGET_ID_SHAPE) })
    .min(1, { error: shapeError('limit target id', TARGET_ID_SHAPE) }),
});

/** What the user edits: everything about a limit except its identity. */
export const limitDraftSchema = z.object({
  // A reference by id, so renaming a site or category (or editing a rule's pattern) keeps the limit.
  target: limitTargetSchema,
  allowanceMinutes: allowanceMinutesSchema,
  mode: z.enum(['soft', 'hard'], { error: shapeError('limit mode', '"soft" or "hard"') }),
  // Only a soft block offers extra minutes, but a hard limit keeps the value so switching mode
  // back does not lose what the user chose.
  extraMinutes: extraMinutesSchema.default(DEFAULT_EXTRA_MINUTES),
  // Warn when this many minutes are left. Absent keeps the default 80% share of the allowance, so
  // limits stored before the setting existed behave as they always did.
  warningMinutes: warningMinutesSchema.optional(),
  enabled: z.boolean({ error: shapeError('enabled flag', 'true or false') }),
});

export const limitSchema = limitDraftSchema.extend({
  id: z
    .string({ error: shapeError('limit id', 'a non-empty string') })
    .min(1, { error: shapeError('limit id', 'a non-empty string') }),
});

/** The identity of a target, used to compare two limits: "rule:<id>" or "category:<id>". */
export function limitTargetKey(target: { kind: string; id: string }): string {
  return `${target.kind}:${target.id}`;
}

function collectDuplicateIssues(values: readonly string[], kind: string, expected: string) {
  const seen = new Set<string>();
  const issues: { code: 'custom'; path: (string | number)[]; message: string }[] = [];
  values.forEach((value, index) => {
    const message = `Duplicate ${kind}: got ${JSON.stringify(value)}, expected ${expected}`;
    if (seen.has(value)) issues.push({ code: 'custom', path: [index], message });
    seen.add(value);
  });
  return issues;
}

/** A list of limits where no target (at most one limit per site or category) and no id repeats. */
export const limitListSchema = z.array(limitSchema).superRefine((limits, context) => {
  const targetIssues = collectDuplicateIssues(
    limits.map((limit) => limitTargetKey(limit.target)),
    'limit target',
    'a site or category that has no other limit',
  );
  const idIssues = collectDuplicateIssues(
    limits.map((limit) => limit.id),
    'limit id',
    'an id used by one limit only',
  );
  [...targetIssues, ...idIssues].forEach((issue) => context.addIssue(issue));
});

export type Limit = z.infer<typeof limitSchema>;
export type LimitDraft = z.infer<typeof limitDraftSchema>;
export type LimitTarget = z.infer<typeof limitTargetSchema>;
export type LimitMode = LimitDraft['mode'];
