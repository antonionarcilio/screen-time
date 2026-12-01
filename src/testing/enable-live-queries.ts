import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';

/**
 * Dexie's `liveQuery` silently never runs when the global `indexedDB` is missing (jsdom has none),
 * even for databases built with an injected factory. Registering a factory as Dexie's default
 * makes live queries work in tests; mutation notifications are in-process, so they still reach
 * every in-memory database.
 *
 * @example enableLiveQueries()
 */
export function enableLiveQueries(): void {
  Dexie.dependencies.indexedDB = new IDBFactory();
  Dexie.dependencies.IDBKeyRange = IDBKeyRange;
}
