import { parseLocalDayKey, type LocalDayKey } from './local-calendar';

interface ZoneParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function createZoneFormatter(timeZone: string): Intl.DateTimeFormat {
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

/**
 * The local calendar day an instant belongs to in the given IANA time zone.
 *
 * @example localDayOf(Date.UTC(2026, 0, 1, 2), 'America/Sao_Paulo') // '2025-12-31'
 */
export function localDayOf(epochMilliseconds: number, timeZone: string): LocalDayKey {
  const { year, month, day } = readZoneParts(epochMilliseconds, timeZone);
  const pad = (value: number, width: number) => String(value).padStart(width, '0');
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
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
