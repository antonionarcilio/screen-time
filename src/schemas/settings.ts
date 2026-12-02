import { z } from 'zod';
import { shapeError } from './shape-error';

export const MINIMUM_IDLE_THRESHOLD_SECONDS = 15;
export const DEFAULT_IDLE_THRESHOLD_SECONDS = 120;
// One day: far above any useful value, and well inside what the browser idle API accepts.
export const MAXIMUM_IDLE_THRESHOLD_SECONDS = 86_400;

const idleThresholdExpectedShape = `an integer number of seconds from ${MINIMUM_IDLE_THRESHOLD_SECONDS} to ${MAXIMUM_IDLE_THRESHOLD_SECONDS}`;
const idleThresholdError = shapeError('idle threshold', idleThresholdExpectedShape);

export const idleThresholdSecondsSchema = z
  .number({ error: idleThresholdError })
  .int({ error: idleThresholdError })
  .min(MINIMUM_IDLE_THRESHOLD_SECONDS, { error: idleThresholdError })
  .max(MAXIMUM_IDLE_THRESHOLD_SECONDS, { error: idleThresholdError });

export const DEFAULT_OBSERVED_RETENTION_DAYS = 90;
const observedRetentionDaysError = shapeError(
  'observed data retention',
  'a positive whole number of days',
);

/** How long observed buckets are kept: a positive whole number of days (see core/observation). */
export const observedRetentionDaysSchema = z
  .number({ error: observedRetentionDaysError })
  .int({ error: observedRetentionDaysError })
  .positive({ error: observedRetentionDaysError });

export const LANGUAGE_CHOICES = ['browser', 'pt_BR', 'en'] as const;
export const THEME_CHOICES = ['system', 'light', 'dark'] as const;

const languageError = shapeError('language', `one of ${LANGUAGE_CHOICES.join(', ')}`);
const themeError = shapeError('theme', `one of ${THEME_CHOICES.join(', ')}`);
const trackIncognitoError = shapeError('incognito tracking', 'true or false');
// How a window in full screen is counted: "normal" counts it like any window (the default),
// "counts-when-idle" keeps counting it while the system is idle, "never-counts" leaves it out.
export const FULLSCREEN_BEHAVIORS = ['normal', 'counts-when-idle', 'never-counts'] as const;
const fullscreenBehaviorError = shapeError(
  'full screen behavior',
  `one of "${FULLSCREEN_BEHAVIORS.join('", "')}"`,
);

// "allowlist" records only the user's monitored sites (the default); "all" also observes the sites
// outside the list, as totals per local day and hour (see core/session-tracking/tracking-tier).
export const MONITORING_MODES = ['allowlist', 'all'] as const;
const monitoringModeError = shapeError(
  'monitoring mode',
  `one of "${MONITORING_MODES.join('", "')}"`,
);

const idleThresholdField = idleThresholdSecondsSchema;
// 'browser' follows the browser UI language; the others override it (see platform/translate).
const languageField = z.enum(LANGUAGE_CHOICES, { error: languageError });
const themeField = z.enum(THEME_CHOICES, { error: themeError });
const trackIncognitoField = z.boolean({ error: trackIncognitoError });
const fullscreenBehaviorField = z.enum(FULLSCREEN_BEHAVIORS, { error: fullscreenBehaviorError });
const monitoringModeField = z.enum(MONITORING_MODES, { error: monitoringModeError });

/**
 * Every setting has a default, so an empty store (or one written before a setting existed) reads
 * as complete. Later settings are added as fields here and in the change schema below.
 */
const settingsObjectSchema = z
  .object({
    idleThresholdSeconds: idleThresholdField.default(DEFAULT_IDLE_THRESHOLD_SECONDS),
    language: languageField.default('browser'),
    theme: themeField.default('system'),
    trackIncognito: trackIncognitoField.default(false),
    monitoringMode: monitoringModeField.default('allowlist'),
    fullscreenBehavior: fullscreenBehaviorField.default('normal'),
    observedRetentionDays: observedRetentionDaysSchema.default(DEFAULT_OBSERVED_RETENTION_DAYS),
  })
  .strict();

// Settings written before the three-valued full-screen setting carry a boolean, "count full screen
// as activity": true becomes "counts-when-idle" and false "normal". Stored profiles and old backups
// keep loading, and the next save writes only the new field. A value that is not a boolean is left
// for the strict schema to reject with its own message.
function migrateLegacyFullscreenSetting(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw;
  if (!('countFullscreenAsActivity' in raw)) return raw;
  const { countFullscreenAsActivity, ...rest } = raw as Record<string, unknown>;
  if ('fullscreenBehavior' in rest) return rest;
  if (typeof countFullscreenAsActivity !== 'boolean') return raw;
  return { ...rest, fullscreenBehavior: countFullscreenAsActivity ? 'counts-when-idle' : 'normal' };
}

export const settingsSchema = z.preprocess(migrateLegacyFullscreenSetting, settingsObjectSchema);

/**
 * A change to some settings: any subset of the fields, each one validated like in the full shape.
 * Built from the fields without defaults on purpose: `settingsSchema.partial()` would still fill
 * the defaults of absent fields and a one-field change would reset every other setting.
 */
export const settingsChangeSchema = z
  .object({
    idleThresholdSeconds: idleThresholdField.optional(),
    language: languageField.optional(),
    theme: themeField.optional(),
    trackIncognito: trackIncognitoField.optional(),
    monitoringMode: monitoringModeField.optional(),
    fullscreenBehavior: fullscreenBehaviorField.optional(),
    observedRetentionDays: observedRetentionDaysSchema.optional(),
  })
  .strict();

export type Settings = z.infer<typeof settingsSchema>;
export type SettingsChange = z.infer<typeof settingsChangeSchema>;

export type LanguageChoice = Settings['language'];
export type ThemeChoice = Settings['theme'];
export type MonitoringMode = Settings['monitoringMode'];
export type FullscreenBehavior = Settings['fullscreenBehavior'];
