import Dexie, { type DexieOptions, type EntityTable } from 'dexie';
import type { StoredInterval } from '@/schemas/interval';

export const DATABASE_NAME = 'screen-time';

/**
 * The extension's IndexedDB. The schema is versioned: a change to a table or index is a new
 * `version(n)` block (with `.upgrade()` when rows must move), never an edit of an older block, so
 * existing users' data migrates in place.
 */
export class ScreenTimeDatabase extends Dexie {
  intervals!: EntityTable<StoredInterval, 'id'>;

  /** `options` lets tests inject an in-memory IndexedDB; production passes nothing. */
  constructor(options?: DexieOptions) {
    super(DATABASE_NAME, options);
    // [hostname+startedAt] serves per-site range queries from reports without a full scan.
    this.version(1).stores({ intervals: '++id, startedAt, hostname, [hostname+startedAt]' });
  }
}

/**
 * Opens the production database lazily (Dexie connects on the first query).
 *
 * @example const database = openScreenTimeDatabase()
 */
export function openScreenTimeDatabase(): ScreenTimeDatabase {
  return new ScreenTimeDatabase();
}
