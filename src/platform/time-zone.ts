/**
 * The time zone of the user's machine, whose midnights bound the day of a limit. Read here (not in
 * the core) because the core receives the zone as an argument.
 *
 * @example readLocalTimeZone() // "America/Sao_Paulo"
 */
export function readLocalTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
