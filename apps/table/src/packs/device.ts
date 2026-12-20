/**
 * The books added to this device: each kept whole as its `.ltwbook` file's bytes with its shelf entry, in
 * the browser's IndexedDB (database `ltw-table`, store `books`, keyed by the book's id). Nothing
 * leaves the device. A browser that refuses IndexedDB (some private windows) still opens the
 * starter books; adding one then says why it cannot.
 */
import type { ShelfEntry } from './shelf.ts';

export interface StoredBook {
  readonly id: string;
  readonly shelf: ShelfEntry;
  /** The file's bytes: Safari's IndexedDB refuses some `File` objects, never an ArrayBuffer. */
  readonly bytes: ArrayBuffer;
  readonly added: number;
}

const NAME = 'ltw-table';
const STORE = 'books';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('IndexedDB did not open'));
    };
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  act: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = act(tx.objectStore(STORE));
      tx.oncomplete = () => {
        resolve(request.result);
      };
      tx.onerror = () => {
        reject(tx.error ?? new Error('IndexedDB transaction failed'));
      };
      tx.onabort = () => {
        reject(tx.error ?? new Error('IndexedDB transaction aborted (storage full?)'));
      };
    });
  } finally {
    db.close();
  }
}

export const storedBooks = (): Promise<StoredBook[]> =>
  run('readonly', (store) => store.getAll() as IDBRequest<StoredBook[]>).catch(() => []);

export const storedBook = (id: string): Promise<StoredBook | undefined> =>
  run('readonly', (store) => store.get(id) as IDBRequest<StoredBook | undefined>);

export const keepBook = (book: StoredBook): Promise<IDBValidKey> =>
  run('readwrite', (store) => store.put(book));

export const forgetBook = (id: string): Promise<undefined> =>
  run('readwrite', (store) => store.delete(id));
