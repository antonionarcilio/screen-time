import { z } from 'zod';
import { recordedHostnameSchema } from './interval';
import { shapeError } from './shape-error';

const windowOrTabId = (label: string) =>
  z.number({ error: shapeError(label, 'an integer browser id') }).int({
    error: shapeError(label, 'an integer browser id'),
  });

/**
 * The tab that currently has the user's attention. `monitoredHostname` is set only when the tab
 * counts (http(s), not incognito, matches an enabled rule), so hostnames outside the list never
 * reach any storage, session storage included.
 */
export const focusedTabSchema = z
  .object({
    windowId: windowOrTabId('focused window id'),
    tabId: windowOrTabId('focused tab id'),
    monitoredHostname: recordedHostnameSchema.nullable(),
    // Set only while the "monitor everything" mode is on and the tab is outside the list: it is
    // the observed counterpart of `monitoredHostname`. Defaulted so states saved before it
    // existed still read as "nothing observed".
    observedHostname: recordedHostnameSchema.nullable().default(null),
  })
  .strict();

/** The interval in progress: enough to close it later, nothing else. */
export const openIntervalSchema = z
  .object({
    hostname: recordedHostnameSchema,
    startedAt: z
      .number({ error: shapeError('open interval start', 'an integer epoch in milliseconds') })
      .int({ error: shapeError('open interval start', 'an integer epoch in milliseconds') }),
    // Last time the heartbeat alarm saw this interval alive; absent until the first beat.
    lastHeartbeatAt: z
      .number({ error: shapeError('last heartbeat', 'an integer epoch in milliseconds') })
      .int({ error: shapeError('last heartbeat', 'an integer epoch in milliseconds') })
      .optional(),
  })
  .strict();

/** The observed session in progress: same shape as an interval, but it closes into buckets. */
export const openObservedSessionSchema = openIntervalSchema;

export const trackingStateSchema = z
  .object({
    focusedTab: focusedTabSchema.nullable(),
    openInterval: openIntervalSchema.nullable(),
    // Never both this and `openInterval`: a tab is monitored or observed. Defaulted for old states.
    openObservedSession: openObservedSessionSchema.nullable().default(null),
    // True while the system reports idle or locked. Defaulted so a state saved before this field
    // existed still reads as active.
    idle: z.boolean({ error: shapeError('idle flag', 'true or false') }).default(false),
    // True while the screen is locked (also counted in `idle`): the full-screen rule never
    // overrides it. Defaulted for states saved before this field existed.
    locked: z.boolean({ error: shapeError('locked flag', 'true or false') }).default(false),
    // Whether the focused window is in full screen; false when nothing is focused.
    windowFullscreen: z
      .boolean({ error: shapeError('window full screen flag', 'true or false') })
      .default(false),
  })
  .strict();

export type FocusedTab = z.infer<typeof focusedTabSchema>;
export type OpenInterval = z.infer<typeof openIntervalSchema>;
export type TrackingState = z.infer<typeof trackingStateSchema>;
