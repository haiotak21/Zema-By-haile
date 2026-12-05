// "Add to playlist" menu for the song that's playing: pick one of your playlists or make a new one.
import { tr } from '../utils/tr';
import React, { useEffect, useRef, useState } from 'react';
import { ListPlus, Check, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { emitLibraryChange } from '../lib/libraryEvents';

interface Playlist {
  id: string;
  title: string;
  songIds: string[];
}

export const AddToPlaylistButton: React.FC<{ songId: string; onMessage: (m: string) => void }> = ({ songId, onMessage }) => {
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<Playlist[] | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    api.get<Playlist[]>('/api/playlists').then(setLists).catch(() => setLists([]));
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const add = async (p: Playlist) => {
    if (p.songIds.includes(songId)) return;
    setBusy(true);
    try {
      const updated = await api.post<Playlist>(`/api/playlists/${p.id}/songs`, { songId });
      setLists((l) => l?.map((x) => (x.id === p.id ? updated : x)) || null);
      emitLibraryChange({ kind: 'playlist', playlistId: p.id });
      onMessage(`Added to "${p.title}"`);
      setOpen(false);
    } catch (err) {
      onMessage(err instanceof Error ? err.message : tr('Could not add the song'));
    } finally {
      setBusy(false);
    }
  };

  const createAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    try {
      const p = await api.post<Playlist>('/api/playlists', { title: newTitle.trim(), songIds: [songId] });
      onMessage(`Added to new playlist "${p.title}"`);
      emitLibraryChange({ kind: 'playlist', playlistId: p.id });
      setNewTitle('');
      setOpen(false);
    } catch (err) {
      onMessage(err instanceof Error ? err.message : tr('Could not create the playlist'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={tr('Add to playlist')} title={tr('Add to playlist')} className="text-[#bac9cd] hover:text-[#00ddfa] cursor-pointer">
        <ListPlus className="w-5 h-5" />
      </button>
      {open && (
        <div role="dialog" aria-label={tr('Add to playlist')} className="absolute bottom-full mb-3 left-0 w-64 bg-[#1c1b1d] border border-white/10 rounded-xl shadow-2xl p-2 z-[60]">
          <p className="px-2 py-1 text-[11px] uppercase tracking-wider text-[#859397] font-semibold">{tr('Add to playlist')}</p>
          <div className="max-h-56 overflow-y-auto">
            {lists === null && <p className="px-2 py-2 text-xs text-[#859397]">{tr('Loading…')}</p>}
            {lists?.length === 0 && <p className="px-2 py-2 text-xs text-[#859397]">{tr('No playlists yet — make one below.')}</p>}
            {lists?.map((p) => {
              const inIt = p.songIds.includes(songId);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={busy || inIt}
                  onClick={() => add(p)}
                  className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-left text-sm text-white hover:bg-white/5 disabled:opacity-60 cursor-pointer"
                >
                  <span className="truncate">{p.title}</span>
                  {inIt ? <Check className="w-4 h-4 text-emerald-400" aria-label={tr('already added')} /> : <span className="text-[11px] text-[#859397]">{p.songIds.length}</span>}
                </button>
              );
            })}
          </div>
          <form onSubmit={createAndAdd} className="flex gap-1 mt-1 pt-2 border-t border-white/10">
            <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} maxLength={120} placeholder={tr('New playlist')} aria-label={tr('New playlist name')} className="flex-1 min-w-0 bg-[#131315] border border-[#3b494c] rounded-lg px-2 py-1.5 text-sm text-white outline-none focus:border-[#00ddfa]" />
            <button type="submit" disabled={busy || !newTitle.trim()} aria-label={tr('Create playlist with this song')} className="px-2 rounded-lg bg-[#00ddfa] text-[#001f25] disabled:opacity-40 cursor-pointer">
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
