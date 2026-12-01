import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { ScreenTimeDatabase } from '@/storage/database';

/**
 * The real Screen Time schema over a fresh in-memory IndexedDB, isolated per call.
 *
 * @example const database = createMemoryScreenTimeDatabase()
 */
export function createMemoryScreenTimeDatabase(): ScreenTimeDatabase {
  return new ScreenTimeDatabase({ indexedDB: new IDBFactory(), IDBKeyRange });
}
