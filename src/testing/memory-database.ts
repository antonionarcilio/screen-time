import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';

/**
 * Opens a Dexie database backed by a fresh in-memory IndexedDB, isolated per call so tests never
 * share state.
 *
 * @example const db = createMemoryDatabase('screen-time', { intervals: '++id, startMs' });
 */
export function createMemoryDatabase(name: string, stores: Record<string, string>): Dexie {
  const database = new Dexie(name, { indexedDB: new IDBFactory(), IDBKeyRange });
  database.version(1).stores(stores);
  return database;
}
