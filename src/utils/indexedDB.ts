import { OfflineTrack, Song, Lyrics } from '../types';

const DB_NAME = 'zema_music_db';
const STORE_TRACKS = 'offline_tracks';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'song.id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineTrack(song: Song, lyrics?: Lyrics, audioBlob?: Blob): Promise<OfflineTrack> {
  const db = await openDB();
  const tx = db.transaction(STORE_TRACKS, 'readwrite');
  const store = tx.objectStore(STORE_TRACKS);

  const size = audioBlob ? audioBlob.size : Math.round(song.duration * 12000); // approx size
  let blobUrl: string | undefined = undefined;
  if (audioBlob) {
    blobUrl = URL.createObjectURL(audioBlob);
  }

  const offlineTrack: OfflineTrack = {
    song,
    lyrics,
    downloadedAt: Date.now(),
    sizeBytes: size,
    audioBlobUrl: blobUrl,
  };

  return new Promise((resolve, reject) => {
    const req = store.put(offlineTrack);
    req.onsuccess = () => resolve(offlineTrack);
    req.onerror = () => reject(req.error);
  });
}

export async function getOfflineTracks(): Promise<OfflineTrack[]> {
  const db = await openDB();
  const tx = db.transaction(STORE_TRACKS, 'readonly');
  const store = tx.objectStore(STORE_TRACKS);

  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteOfflineTrack(songId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_TRACKS, 'readwrite');
  const store = tx.objectStore(STORE_TRACKS);

  return new Promise((resolve, reject) => {
    const req = store.delete(songId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function isTrackDownloaded(songId: string): Promise<boolean> {
  const db = await openDB();
  const tx = db.transaction(STORE_TRACKS, 'readonly');
  const store = tx.objectStore(STORE_TRACKS);

  return new Promise((resolve) => {
    const req = store.get(songId);
    req.onsuccess = () => resolve(!!req.result);
    req.onerror = () => resolve(false);
  });
}
