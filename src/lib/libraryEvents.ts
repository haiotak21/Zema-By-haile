// One signal for "the user's library changed" (a like, a playlist edit), so every list on screen —
// Library, Playlists, Search, the player's heart — updates at once instead of after a reload.
import { useEffect, useRef } from 'react';

export type LibraryChange = { kind: 'like'; songId: string; liked: boolean } | { kind: 'playlist'; playlistId?: string };

const EVENT = 'zema:library-changed';

export function emitLibraryChange(change: LibraryChange) {
  window.dispatchEvent(new CustomEvent<LibraryChange>(EVENT, { detail: change }));
}

/** Calls the handler whenever the library changes (the latest handler, so it never sees old state). */
export function useLibraryChanges(handler: (change: LibraryChange) => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const on = (e: Event) => ref.current((e as CustomEvent<LibraryChange>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
}
