import { parseLocalDayKey, type LocalDayKey } from './local-calendar';

interface ZoneParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

// Building an Intl formatter is far costlier than using one, and hour splitting reads the clock
// once per hour of every interval, so each zone's formatter is built once.
const formatters = new Map<string, Intl.DateTimeFormat>();

function createZoneFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached !== undefined) return cached;
  const created = buildZoneFormatter(timeZone);
  formatters.set(timeZone, created);
  return created;
}

function buildZoneFormatter(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function readZoneParts(epochMilliseconds: number, timeZone: string): ZoneParts {
  const parts = createZoneFormatter(timeZone).formatToParts(new Date(epochMilliseconds));
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour'),
    minute: read('minute'),
    second: read('second'),
  };
}

/** Local wall-clock fields of an instant, read as if they were UTC (used to measure the offset). */
function wallClockAsUtc(epochMilliseconds: number, timeZone: string): number {
  const zone = readZoneParts(epochMilliseconds, timeZone);
  return Date.UTC(zone.year, zone.month - 1, zone.day, zone.hour, zone.minute, zone.second);
}

function offsetAt(epochMilliseconds: number, timeZone: string): number {
  // Milliseconds are dropped by the formatter, so compare against the instant truncated to seconds.
  const truncated = Math.floor(epochMilliseconds / 1000) * 1000;
  return wallClockAsUtc(epochMilliseconds, timeZone) - truncated;
}

export interface LocalClock {
  day: LocalDayKey;
  /** Local hour of day, 0 to 23. */
  hour: number;
  /** Zone offset from UTC at this instant, in milliseconds (positive east of Greenwich). */
  offsetMilliseconds: number;
}

/**
 * Local day, hour and UTC offset of an instant from a single formatter call, so callers that
 * walk an interval hour by hour do not pay for three separate reads.
 *
 * @example readLocalClock(Date.UTC(2026, 0, 1, 2, 30), 'America/Sao_Paulo') // { day: '2025-12-31', hour: 23, offsetMilliseconds: -10_800_000 }
 */
export function readLocalClock(epochMilliseconds: number, timeZone: string): LocalClock {
  const zone = readZoneParts(epochMilliseconds, timeZone);
  const wallClock = Date.UTC(
    zone.year,
    zone.month - 1,
    zone.day,
    zone.hour,
    zone.minute,
    zone.second,
  );
  return {
    day: formatZoneDay(zone),
    hour: zone.hour,
    offsetMilliseconds: wallClock - Math.floor(epochMilliseconds / 1000) * 1000,
  };
}

function formatZoneDay({ year, month, day }: ZoneParts): LocalDayKey {
  const pad = (value: number, width: number) => String(value).padStart(width, '0');
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/**
 * The local calendar day an instant belongs to in the given IANA time zone.
 *
 * @example localDayOf(Date.UTC(2026, 0, 1, 2), 'America/Sao_Paulo') // '2025-12-31'
 */
export function localDayOf(epochMilliseconds: number, timeZone: string): LocalDayKey {
  return formatZoneDay(readZoneParts(epochMilliseconds, timeZone));
}

/**
 * The instant (epoch milliseconds, UTC) at which a local day begins. The offset is measured twice
 * because the day's midnight can sit on the other side of a daylight-saving change than the
 * first guess.
 *
 * @example startOfLocalDay('2026-03-09', 'America/Sao_Paulo') // 2026-03-09T03:00:00Z
 */
export function startOfLocalDay(dayKey: LocalDayKey, timeZone: string): number {
  const { year, month, day } = parseLocalDayKey(dayKey);
  const midnightAsUtc = Date.UTC(year, month - 1, day);
  const firstGuess = midnightAsUtc - offsetAt(midnightAsUtc, timeZone);
  return midnightAsUtc - offsetAt(firstGuess, timeZone);
}
