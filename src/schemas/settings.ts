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

/**
 * Every setting has a default, so an empty store (or one written before a setting existed) reads
 * as complete. Later settings (language, theme, incognito...) are added as fields here.
 */
export const settingsSchema = z
  .object({
    idleThresholdSeconds: idleThresholdSecondsSchema.default(DEFAULT_IDLE_THRESHOLD_SECONDS),
  })
  .strict();

/** A change to some settings: any subset of the fields, each one validated like in the full shape. */
export const settingsChangeSchema = settingsSchema.partial().strict();

export type Settings = z.infer<typeof settingsSchema>;
export type SettingsChange = z.infer<typeof settingsChangeSchema>;
