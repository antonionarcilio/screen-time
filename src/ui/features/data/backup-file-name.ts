function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * The download name of a backup, dated in the user's local calendar so it matches their day.
 *
 * @example backupFileName(new Date(2026, 11, 1)) // "screen-time-backup-2026-12-01.json"
 */
export function backupFileName(date: Date): string {
  const day = `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
  return `screen-time-backup-${day}.json`;
}
