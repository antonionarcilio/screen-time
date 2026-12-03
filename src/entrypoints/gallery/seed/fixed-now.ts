// Imported by the Playwright specs too, so it must stay free of path aliases and browser APIs.

/** The instant every visual test pretends it is: Wednesday 2026-03-11 12:00 in Sao Paulo. */
export const FIXED_NOW_ISO = '2026-03-11T15:00:00.000Z';

/** The time zone and locale of every visual test. Sao Paulo has no daylight saving time in 2026. */
export const VISUAL_TIME_ZONE = 'America/Sao_Paulo';
export const VISUAL_LOCALE = 'pt-BR';

/** Offset of `VISUAL_TIME_ZONE` from UTC, in hours (no daylight saving, so a constant). */
export const VISUAL_UTC_OFFSET_HOURS = -3;
