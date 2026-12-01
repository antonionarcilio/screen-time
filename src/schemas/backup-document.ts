import { z } from 'zod';
import { categoryListSchema } from './category';
import { intervalSchema } from './interval';
import { limitListSchema } from './limit';
import { monitoringRuleListSchema } from './monitoring-rule';
import { settingsSchema } from './settings';
import { shapeError } from './shape-error';

/** The format version this app writes. A change to the document is a new number. */
export const BACKUP_FORMAT_VERSION = 2;

/** Every version this app can still read, oldest first. Add the new number here when bumping. */
export const SUPPORTED_BACKUP_FORMAT_VERSIONS = [1, 2] as const;

const rootError = shapeError(
  'backup file',
  'a JSON object with formatVersion, monitoringRules, categories, settings, limits and intervals',
);

const versionError = shapeError(
  'backup format version',
  `one of the supported version numbers ${SUPPORTED_BACKUP_FORMAT_VERSIONS.join(', ')}`,
);

const intervalListSchema = z.array(intervalSchema, {
  error: shapeError('backup intervals', 'a list of intervals'),
});

// A limit points to its target by id: a file whose limit names a site or category the file does
// not contain would restore a limit that can never match anything.
function addDanglingTargetIssues(
  document: { monitoringRules: { id: string }[]; categories: { id: string }[]; limits: LimitList },
  context: z.RefinementCtx,
) {
  const ruleIds = new Set(document.monitoringRules.map((rule) => rule.id));
  const categoryIds = new Set(document.categories.map((category) => category.id));
  document.limits.forEach((limit, index) => {
    const isRule = limit.target.kind === 'rule';
    if ((isRule ? ruleIds : categoryIds).has(limit.target.id)) return;
    const kindName = isRule ? 'monitored site' : 'category';
    context.addIssue({
      code: 'custom',
      path: ['limits', index, 'target'],
      message: `Invalid limit target: got ${kindName} id ${JSON.stringify(limit.target.id)}, expected the id of a ${kindName} in this backup`,
    });
  });
}

type LimitList = z.infer<typeof limitListSchema>;

/**
 * The export/import file in the current format: everything the user owns, in one versioned JSON
 * document. Every part reuses the schema the app already enforces on its own storage, so a file
 * that parses here is one the app would have accepted from the user. Interval rows carry no `id`
 * (a local database detail), per-day limit overrides are deliberately not part of the document,
 * and the document is strict so a hand-edited extra field is rejected.
 */
export const backupDocumentSchema = z
  .object(
    {
      formatVersion: z.literal(BACKUP_FORMAT_VERSION, { error: versionError }),
      monitoringRules: monitoringRuleListSchema,
      categories: categoryListSchema,
      settings: settingsSchema,
      limits: limitListSchema,
      intervals: intervalListSchema,
    },
    { error: rootError },
  )
  .strict()
  .superRefine(addDanglingTargetIssues);

export type BackupDocument = z.infer<typeof backupDocumentSchema>;

// Format 1 had no limits. Strict, so a version-1 file that carries limits anyway is rejected.
const backupDocumentVersion1Schema = z
  .object(
    {
      formatVersion: z.literal(1, { error: versionError }),
      monitoringRules: monitoringRuleListSchema,
      categories: categoryListSchema,
      settings: settingsSchema,
      intervals: intervalListSchema,
    },
    { error: rootError },
  )
  .strict()
  .transform((document): BackupDocument => ({ ...document, formatVersion: 2, limits: [] }));

const SCHEMA_BY_FORMAT_VERSION: Record<number, z.ZodType<BackupDocument>> = {
  1: backupDocumentVersion1Schema,
  [BACKUP_FORMAT_VERSION]: backupDocumentSchema,
};

function readFormatVersion(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return undefined;
  return (value as { formatVersion?: unknown }).formatVersion;
}

/**
 * Parses a backup file of ANY supported version and returns it in the current document shape, so
 * the rest of the app only ever sees one shape. An older version is upgraded (version 1 gets an
 * empty list of limits); an unknown version fails with the supported ones named.
 *
 * @example const result = parseBackupDocument(JSON.parse(text))
 */
export function parseBackupDocument(value: unknown) {
  const version = readFormatVersion(value);
  const schema = typeof version === 'number' ? SCHEMA_BY_FORMAT_VERSION[version] : undefined;
  return (schema ?? backupDocumentSchema).safeParse(value);
}
