import { z } from 'zod';
import { shapeError } from './shape-error';

const retentionDaysError = shapeError('number of days', 'a positive whole number of days');

/** How many days of history to keep when deleting older intervals: 1 or more, whole days. */
export const retentionDaysSchema = z
  .number({ error: retentionDaysError })
  .int({ error: retentionDaysError })
  .positive({ error: retentionDaysError });
