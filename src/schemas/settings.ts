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

export const LANGUAGE_CHOICES = ['browser', 'pt_BR', 'en'] as const;
export const THEME_CHOICES = ['system', 'light', 'dark'] as const;

const languageError = shapeError('language', `one of ${LANGUAGE_CHOICES.join(', ')}`);
const themeError = shapeError('theme', `one of ${THEME_CHOICES.join(', ')}`);
const trackIncognitoError = shapeError('incognito tracking', 'true or false');
const countFullscreenAsActivityError = shapeError('full screen as activity', 'true or false');

// Only `allowlist` exists. The product spec reserves a second mode, "all" (monitor everything), for
// a later version; it is deliberately NOT a member of this schema, so a stored or imported "all" is
// rejected instead of silently accepted as if it were implemented. Implementing it later means
// adding 'all' here and branching in the tracking core, nothing else about the field changes.
export const IMPLEMENTED_MONITORING_MODES = ['allowlist'] as const;
export const RESERVED_MONITORING_MODES = ['all'] as const;
const monitoringModeError = shapeError(
  'monitoring mode',
  `"${IMPLEMENTED_MONITORING_MODES.join('", "')}" ("${RESERVED_MONITORING_MODES.join('", "')}" is reserved and not implemented yet)`,
);

const idleThresholdField = idleThresholdSecondsSchema;
// 'browser' follows the browser UI language; the others override it (see platform/translate).
const languageField = z.enum(LANGUAGE_CHOICES, { error: languageError });
const themeField = z.enum(THEME_CHOICES, { error: themeError });
const trackIncognitoField = z.boolean({ error: trackIncognitoError });
const countFullscreenAsActivityField = z.boolean({ error: countFullscreenAsActivityError });
const monitoringModeField = z.enum(IMPLEMENTED_MONITORING_MODES, { error: monitoringModeError });

/**
 * Every setting has a default, so an empty store (or one written before a setting existed) reads
 * as complete. Later settings are added as fields here and in the change schema below.
 */
export const settingsSchema = z
  .object({
    idleThresholdSeconds: idleThresholdField.default(DEFAULT_IDLE_THRESHOLD_SECONDS),
    language: languageField.default('browser'),
    theme: themeField.default('system'),
    trackIncognito: trackIncognitoField.default(false),
    monitoringMode: monitoringModeField.default('allowlist'),
    countFullscreenAsActivity: countFullscreenAsActivityField.default(false),
  })
  .strict();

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
    countFullscreenAsActivity: countFullscreenAsActivityField.optional(),
  })
  .strict();

export type Settings = z.infer<typeof settingsSchema>;
export type SettingsChange = z.infer<typeof settingsChangeSchema>;

export type LanguageChoice = Settings['language'];
export type ThemeChoice = Settings['theme'];
