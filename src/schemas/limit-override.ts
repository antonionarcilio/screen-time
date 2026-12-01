import { z } from 'zod';
import { shapeError } from './shape-error';

const DAY_KEY_SHAPE = 'a local day written as YYYY-MM-DD';

/**
 * One soft-block decision of the user, kept for the day it was taken: "extra-minutes" is one grant
 * of the limit's extra minutes (the user can take several), "ignore-for-today" drops the limit
 * until local midnight.
 */
export const limitOverrideSchema = z.object({
  limitId: z
    .string({ error: shapeError('override limit id', 'a non-empty string') })
    .min(1, { error: shapeError('override limit id', 'a non-empty string') }),
  day: z
    .string({ error: shapeError('override day', DAY_KEY_SHAPE) })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: shapeError('override day', DAY_KEY_SHAPE) }),
  kind: z.enum(['extra-minutes', 'ignore-for-today'], {
    error: shapeError('override kind', '"extra-minutes" or "ignore-for-today"'),
  }),
});

export const limitOverrideListSchema = z.array(limitOverrideSchema);

export type LimitOverride = z.infer<typeof limitOverrideSchema>;
export type LimitOverrideKind = LimitOverride['kind'];
