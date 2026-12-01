import { z } from 'zod';
import { categoryListSchema } from './category';
import { intervalSchema } from './interval';
import { monitoringRuleListSchema } from './monitoring-rule';
import { settingsSchema } from './settings';
import { shapeError } from './shape-error';

/** The only backup format version that exists. A change to the document is a new number. */
export const BACKUP_FORMAT_VERSION = 1;

const rootError = shapeError(
  'backup file',
  'a JSON object with formatVersion, monitoringRules, categories, settings and intervals',
);

/**
 * The export/import file: everything the user owns, in one versioned JSON document. Every part
 * reuses the schema the app already enforces on its own storage, so a file that parses here is
 * one the app would have accepted from the user. Interval rows carry no `id` (it is a local
 * database detail), and the document is strict so a hand-edited extra field is rejected.
 */
export const backupDocumentSchema = z
  .object(
    {
      formatVersion: z.literal(BACKUP_FORMAT_VERSION, {
        error: shapeError('backup format version', `the number ${BACKUP_FORMAT_VERSION}`),
      }),
      monitoringRules: monitoringRuleListSchema,
      categories: categoryListSchema,
      settings: settingsSchema,
      intervals: z.array(intervalSchema, {
        error: shapeError('backup intervals', 'a list of intervals'),
      }),
    },
    { error: rootError },
  )
  .strict();

export type BackupDocument = z.infer<typeof backupDocumentSchema>;
