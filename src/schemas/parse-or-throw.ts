import type { ZodType, z } from 'zod';

/**
 * Parses an external value and, on failure, throws one readable error that joins every issue
 * (each issue already names the offending value and expected shape). Zod's own `error.message`
 * is a JSON blob, which is unreadable in the console and in the UI.
 *
 * @example parseOrThrow(monitoringRuleListSchema, stored, 'stored monitoring rules')
 */
export function parseOrThrow<Schema extends ZodType>(
  schema: Schema,
  value: unknown,
  description: string,
): z.output<Schema> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issues = result.error.issues.map(
    (issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`,
  );
  throw new Error(`Invalid ${description}: ${issues.join('; ')}`);
}
