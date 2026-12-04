import { z } from 'zod';
import { categoryListSchema } from './category';
import { excludedHostnameListSchema } from './excluded-hostnames';
import { intervalSchema } from './interval';
import { limitListSchema } from './limit';
import { monitoringRuleListSchema } from './monitoring-rule';
import { observedBucketSchema } from './observed-bucket';
import { settingsSchema } from './settings';
import { shapeError } from './shape-error';

/** The format version this app writes. A change to the document is a new number. */
export const BACKUP_FORMAT_VERSION = 4;

/** Every version this app can still read, oldest first. Add the new number here when bumping. */
export const SUPPORTED_BACKUP_FORMAT_VERSIONS = [1, 2, 3, 4] as const;

const rootError = shapeError(
  'backup file',
  'a JSON object with formatVersion, monitoringRules, categories, settings, limits, intervals, excludedHostnames and observed',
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
// The observed totals sit in their own top-level section so the sensitive part of the file is easy
// to spot (and to strip) by eye. Its rows are validated like stored buckets.
const observedSectionSchema = z
  .array(observedBucketSchema, {
    error: shapeError('backup observed totals', 'a list of observed buckets'),
  })
  .superRefine(addDuplicateBucketIssues);

// Two rows for one (day, hour, hostname) would make the import's bulk add fail half way.
function addDuplicateBucketIssues(
  buckets: { day: string; hour: number; hostname: string }[],
  context: z.RefinementCtx,
) {
  const seen = new Set<string>();
  buckets.forEach(({ day, hour, hostname }, index) => {
    const identity = JSON.stringify([day, hour, hostname]);
    if (seen.has(identity)) {
      context.addIssue({
        code: 'custom',
        path: [index],
        message: `Duplicate observed bucket: got day ${JSON.stringify(day)}, hour ${hour} and hostname ${JSON.stringify(hostname)} twice, expected one row per day, hour and hostname`,
      });
    }
    seen.add(identity);
  });
}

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

// The parts every version has; later versions add to it and each version is strict.
const sharedFields = {
  monitoringRules: monitoringRuleListSchema,
  categories: categoryListSchema,
  settings: settingsSchema,
  intervals: intervalListSchema,
};

/**
 * The export/import file in the current format: everything the user owns, in one versioned JSON
 * document. Every part reuses the schema the app already enforces on its own storage, so a file
 * that parses here is one the app would have accepted from the user. Interval rows carry no `id`
 * (a local database detail), per-day limit overrides are deliberately not part of the document,
 * and the document is strict so a hand-edited extra field is rejected. The observed browsing
 * totals live in the separate top-level `observed` section.
 */
export const backupDocumentSchema = z
  .object(
    {
      formatVersion: z.literal(BACKUP_FORMAT_VERSION, { error: versionError }),
      ...sharedFields,
      limits: limitListSchema,
      excludedHostnames: excludedHostnameListSchema,
      observed: observedSectionSchema,
    },
    { error: rootError },
  )
  .strict()
  .superRefine(addDanglingTargetIssues);

export type BackupDocument = z.infer<typeof backupDocumentSchema>;

// Format 3 had the same sections, but its limits carried no warning minutes: they upgrade as they
// are (a limit without them keeps the default 80% warning). Strict, like every version.
const backupDocumentVersion3Schema = z
  .object(
    {
      formatVersion: z.literal(3, { error: versionError }),
      ...sharedFields,
      limits: limitListSchema,
      excludedHostnames: excludedHostnameListSchema,
      observed: observedSectionSchema,
    },
    { error: rootError },
  )
  .strict()
  .superRefine(addDanglingTargetIssues)
  .transform((document): BackupDocument => ({ ...document, formatVersion: BACKUP_FORMAT_VERSION }));

// Format 2 had no exclusion list and no observed totals: it upgrades to both empty. Strict, so a
// version-2 file that carries them anyway is rejected.
const backupDocumentVersion2Schema = z
  .object(
    {
      formatVersion: z.literal(2, { error: versionError }),
      ...sharedFields,
      limits: limitListSchema,
    },
    { error: rootError },
  )
  .strict()
  .superRefine(addDanglingTargetIssues)
  .transform((document): BackupDocument => ({
    ...document,
    formatVersion: BACKUP_FORMAT_VERSION,
    excludedHostnames: [],
    observed: [],
  }));

// Format 1 had no limits either. Strict, so a version-1 file that carries limits is rejected.
const backupDocumentVersion1Schema = z
  .object(
    { formatVersion: z.literal(1, { error: versionError }), ...sharedFields },
    { error: rootError },
  )
  .strict()
  .transform((document): BackupDocument => ({
    ...document,
    formatVersion: BACKUP_FORMAT_VERSION,
    limits: [],
    excludedHostnames: [],
    observed: [],
  }));

// One entry per supported version. A later spec adds version 5 by bumping the constants above,
// writing its strict schema and adding its entry here (older entries keep upgrading to the newest).
const SCHEMA_BY_FORMAT_VERSION: Record<number, z.ZodType<BackupDocument>> = {
  1: backupDocumentVersion1Schema,
  2: backupDocumentVersion2Schema,
  3: backupDocumentVersion3Schema,
  [BACKUP_FORMAT_VERSION]: backupDocumentSchema,
};

function readFormatVersion(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return undefined;
  return (value as { formatVersion?: unknown }).formatVersion;
}

/**
 * Parses a backup file of ANY supported version and returns it in the current document shape, so
 * the rest of the app only ever sees one shape. An older version is upgraded (version 1 gets an
 * empty list of limits, versions 1 and 2 get no exclusions and no observed totals); an unknown version fails with the supported ones named.
 *
 * @example const result = parseBackupDocument(JSON.parse(text))
 */
export function parseBackupDocument(value: unknown) {
  const version = readFormatVersion(value);
  const schema = typeof version === 'number' ? SCHEMA_BY_FORMAT_VERSION[version] : undefined;
  return (schema ?? backupDocumentSchema).safeParse(value);
}
