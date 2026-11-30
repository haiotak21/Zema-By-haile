// Downloaded songs, stored on the device (IndexedDB) so they play with no data and no connection.
import { OfflineTrack } from '../types';

const DB_NAME = 'zema_music_db';
const DB_VERSION = 2; // v2: tracks store the real audio Blob (v1 only stored the song's details)
const STORE_TRACKS = 'offline_tracks';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      // v1 entries had no audio, so they were never really offline: start clean.
      if (db.objectStoreNames.contains(STORE_TRACKS)) db.deleteObjectStore(STORE_TRACKS);
      db.createObjectStore(STORE_TRACKS, { keyPath: 'song.id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE_TRACKS, mode);
        const req = fn(tx.objectStore(STORE_TRACKS));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => db.close();
      })
  );
}

export const saveOfflineTrack = (track: OfflineTrack) => run('readwrite', (s) => s.put(track)).then(() => track);
export const getOfflineTracks = () => run<OfflineTrack[]>('readonly', (s) => s.getAll()).then((r) => r || []);
export const getOfflineTrack = (songId: string) => run<OfflineTrack | undefined>('readonly', (s) => s.get(songId));
export const deleteOfflineTrack = (songId: string) => run('readwrite', (s) => s.delete(songId)).then(() => undefined);
