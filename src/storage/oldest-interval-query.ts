import type { ScreenTimeDatabase } from './database';

/**
 * Start of the oldest stored interval (epoch milliseconds), or null when none is stored. It
 * bounds how far back the week selector may go. Wrap it in Dexie `liveQuery` to follow deletions
 * and imports.
 *
 * @example const oldest = await queryOldestIntervalStart(database)
 */
export async function queryOldestIntervalStart(
  database: ScreenTimeDatabase,
): Promise<number | null> {
  const oldest = await database.intervals.orderBy('startedAt').first();
  return oldest?.startedAt ?? null;
}
