import { translate } from '@/platform/translate';

// Indexed by weekday number, 0 for Sunday (the numbering the core reports use).
const WEEKDAY_MESSAGE_NAMES = [
  'reportsWeekdaySunday',
  'reportsWeekdayMonday',
  'reportsWeekdayTuesday',
  'reportsWeekdayWednesday',
  'reportsWeekdayThursday',
  'reportsWeekdayFriday',
  'reportsWeekdaySaturday',
] as const;

/** Short translated name of a weekday number (0 is Sunday). */
export function weekdayLabel(weekday: string | number): string {
  const messageName = WEEKDAY_MESSAGE_NAMES[Number(weekday)];
  if (messageName === undefined) {
    throw new Error(`Invalid weekday: got ${String(weekday)}, expected an integer from 0 to 6`);
  }
  return translate(messageName);
}
