import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { ScreenTimeDatabase } from '@/storage/database';

/**
 * The real Screen Time schema over a fresh in-memory IndexedDB, isolated per call.
 *
 * @example const database = createMemoryScreenTimeDatabase()
 */
export function createMemoryScreenTimeDatabase(): ScreenTimeDatabase {
  const indexedDB = new IDBFactory();
  // liveQuery silently never runs unless Dexie finds a global IndexedDB implementation, even when
  // the database was given its own, so tests of live views register the in-memory one globally too.
  Dexie.dependencies.indexedDB = indexedDB;
  Dexie.dependencies.IDBKeyRange = IDBKeyRange;
  return new ScreenTimeDatabase({ indexedDB, IDBKeyRange });
}
