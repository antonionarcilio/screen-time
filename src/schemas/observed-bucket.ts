import { z } from 'zod';
import { parseLocalDayKey } from '@/core/reporting/local-calendar';
import { recordedHostnameSchema } from './interval';
import { shapeError } from './shape-error';

const DAY_SHAPE = 'a real local calendar day like "2026-03-09"';
const dayError = shapeError('observed bucket day', DAY_SHAPE);
const hourError = shapeError('observed bucket hour', 'an integer from 0 to 23');
const millisecondsError = shapeError('observed bucket milliseconds', 'a positive integer');

/**
 * Total time observed on one hostname in one local hour. Only the hostname, the local day and
 * hour and a total exist on purpose: no address, title or interval, so the fine timeline of
 * browsing outside the user's list is never kept.
 */
export const observedBucketSchema = z
  .object({
    day: z.string({ error: dayError }).refine(isRealDay, { error: dayError }),
    hour: z
      .number({ error: hourError })
      .int({ error: hourError })
      .min(0, { error: hourError })
      .max(23, { error: hourError }),
    hostname: recordedHostnameSchema,
    milliseconds: z
      .number({ error: millisecondsError })
      .int({ error: millisecondsError })
      .positive({ error: millisecondsError }),
  })
  .strict();

function isRealDay(day: string): boolean {
  try {
    parseLocalDayKey(day);
    return true;
  } catch {
    return false;
  }
}

export type ObservedBucket = z.infer<typeof observedBucketSchema>;
