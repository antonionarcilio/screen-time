import { z } from 'zod';
import { isValidHostname, normalizeHostname } from '@/core/monitoring-rules/hostname';
import { shapeError } from './shape-error';

const HOSTNAME_SHAPE =
  'a normalized hostname like "facebook.com" (lowercase, no "www." prefix, no scheme, path, port or query)';

/** A hostname exactly as the product records it: nothing that could carry a URL or a query. */
export const recordedHostnameSchema = z
  .string({ error: shapeError('interval hostname', HOSTNAME_SHAPE) })
  .refine((hostname) => normalizeHostname(hostname) === hostname && isValidHostname(hostname), {
    error: shapeError('interval hostname', HOSTNAME_SHAPE),
  });

const epochMilliseconds = (label: string) =>
  z
    .number({ error: shapeError(label, 'an integer epoch in milliseconds (UTC)') })
    .int({ error: shapeError(label, 'an integer epoch in milliseconds (UTC)') })
    .nonnegative({ error: shapeError(label, 'an integer epoch in milliseconds (UTC)') });

/**
 * One recorded stretch of attention on a hostname. Only the hostname and UTC times exist on
 * purpose: no URL, title or query string, and no rule or category (those resolve at query time).
 */
export const intervalSchema = z
  .object({
    hostname: recordedHostnameSchema,
    startedAt: epochMilliseconds('interval start'),
    endedAt: epochMilliseconds('interval end'),
  })
  .strict()
  .refine((interval) => interval.endedAt > interval.startedAt, {
    error: (issue) => {
      const { startedAt, endedAt } = issue.input as { startedAt: number; endedAt: number };
      return `Invalid interval: got start ${startedAt} and end ${endedAt}, expected an end after the start`;
    },
  });

export type Interval = z.infer<typeof intervalSchema>;
export type StoredInterval = Interval & { id: number };
