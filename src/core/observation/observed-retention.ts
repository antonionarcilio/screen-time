import { addDays, type LocalDayKey } from '@/core/reporting/local-calendar';
import { localDayOf } from '@/core/reporting/time-zone-days';

/**
 * The oldest local day whose observed buckets are still kept. Buckets of days BEFORE it are
 * deleted; the boundary day itself is kept. With 90 days of retention, a bucket from exactly 90
 * days ago (by local calendar) stays and one from 91 days ago goes: the whole day is kept or
 * dropped together, so a day is never half deleted, and "N days" never cuts today's data short.
 * Time is passed in because the core never reads the clock.
 *
 * @example oldestRetainedDay(Date.UTC(2026, 3, 10, 12), 'UTC', 90) // '2026-01-10'
 */
export function oldestRetainedDay(
  nowMilliseconds: number,
  timeZone: string,
  retentionDays: number,
): LocalDayKey {
  if (!Number.isInteger(retentionDays) || retentionDays < 1) {
    throw new Error(
      `Invalid observed data retention: got ${JSON.stringify(retentionDays)}, expected a positive whole number of days`,
    );
  }
  return addDays(localDayOf(nowMilliseconds, timeZone), -retentionDays);
}
