import { z } from 'zod';
import { isValidHostname, normalizeHostname } from '@/core/monitoring-rules/hostname';

const EXCLUDED_HOSTNAME_SHAPE =
  'a hostname like "bank.example.com" (letters, digits, hyphens and dots; at least two labels; no scheme, path or port)';

function invalidHostnameMessage(issue: { input?: unknown }): string {
  return `Invalid excluded hostname: got ${JSON.stringify(issue.input)}, expected ${EXCLUDED_HOSTNAME_SHAPE}`;
}

/** One entry of the exclusion list: validated and normalized exactly like a monitoring pattern. */
export const excludedHostnameSchema = z
  .string({ error: invalidHostnameMessage })
  .refine((raw) => isValidHostname(normalizeHostname(raw)), { error: invalidHostnameMessage })
  .transform(normalizeHostname);

/** The stored list: normalized entries with none repeated (compared after normalization). */
export const excludedHostnameListSchema = z
  .array(excludedHostnameSchema)
  .superRefine((hostnames, context) => {
    const seen = new Set<string>();
    hostnames.forEach((hostname, index) => {
      if (seen.has(hostname)) {
        context.addIssue({
          code: 'custom',
          path: [index],
          message: `Duplicate excluded hostname: got ${JSON.stringify(hostname)}, expected a hostname that is not already excluded`,
        });
      }
      seen.add(hostname);
    });
  });
