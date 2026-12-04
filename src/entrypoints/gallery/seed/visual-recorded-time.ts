import type { BackupDocument } from '@/schemas/backup-document';
import { FIXED_NOW_ISO, VISUAL_UTC_OFFSET_HOURS } from './fixed-now';
import { MONITORED_HOSTNAMES } from './visual-configuration';

const HOUR = 3_600_000;
const MINUTE = 60_000;
const DAY = 24 * HOUR;
const DAYS_OF_HISTORY = 14;
// Three weeks of history before the current one, so the Discover sparklines and change badges have
// something to compare; the last 7 days (the default report range) are the first week of it.
const OBSERVED_DAYS = 28;
const OBSERVED_HOSTNAMES = ['news.example.org', 'wikipedia.org', 'stackoverflow.com'];

// UTC instant of the local midnight that starts the fixed day.
function startOfFixedDay(): number {
  const localNow = Date.parse(FIXED_NOW_ISO) + VISUAL_UTC_OFFSET_HOURS * HOUR;
  return localNow - (localNow % DAY) - VISUAL_UTC_OFFSET_HOURS * HOUR;
}

// Pure arithmetic instead of a random generator: the same seed on every run, on every machine.
function minutesFor(dayOffset: number, siteIndex: number): number {
  return 10 + ((dayOffset * 7 + siteIndex * 13) % 40);
}

function buildIntervalsOfDay(dayOffset: number): BackupDocument['intervals'] {
  const dayStart = startOfFixedDay() - dayOffset * DAY;
  const now = Date.parse(FIXED_NOW_ISO);
  const sessions = MONITORED_HOSTNAMES.flatMap((hostname, siteIndex) => {
    const morningHour = 7 + ((siteIndex * 3 + dayOffset) % 5);
    const eveningHour = 19 + (siteIndex % 3);
    return [morningHour, eveningHour].map((hour) => {
      const startedAt = dayStart + hour * HOUR;
      return {
        hostname,
        startedAt,
        endedAt: startedAt + minutesFor(dayOffset, siteIndex) * MINUTE,
      };
    });
  });
  return sessions.filter((interval) => interval.endedAt <= now);
}

/** Two weeks of intervals on the monitored sites, none of them later than the fixed instant. */
export function buildVisualIntervals(): BackupDocument['intervals'] {
  const offsets = Array.from({ length: DAYS_OF_HISTORY }, (_, offset) => offset);
  return offsets.flatMap(buildIntervalsOfDay);
}

function localDayKey(dayStart: number): string {
  return new Date(dayStart + VISUAL_UTC_OFFSET_HOURS * HOUR).toISOString().slice(0, 10);
}

function buildObservedBucketsOfDay(dayOffset: number): BackupDocument['observed'] {
  const day = localDayKey(startOfFixedDay() - dayOffset * DAY);
  return OBSERVED_HOSTNAMES.map((hostname, index) => ({
    day,
    hour: 9 + index,
    hostname,
    milliseconds: (12 + ((dayOffset * 5 + index * 11) % 40)) * MINUTE,
  }));
}

/** Four weeks of observed totals (the "monitor everything" mode) on sites outside the list. */
export function buildVisualObservedBuckets(): BackupDocument['observed'] {
  const offsets = Array.from({ length: OBSERVED_DAYS }, (_, offset) => offset);
  return offsets.flatMap(buildObservedBucketsOfDay);
}
