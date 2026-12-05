// Playlists: the signed-in user's own playlists and liked songs (real data from /api/playlists, /api/user/likes).
import React, { useEffect, useState } from 'react';
import { Play, Pause, Trash2, Plus, Heart, ListMusic, ListPlus, Pencil, Share2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import type { Song } from '../types';
import { playlistPath } from '../lib/useUrlTab';
import { shareLink } from '../lib/share';
import { SongMenu } from '../components/SongMenu';
import { tr } from '../utils/tr';
import { emitLibraryChange, useLibraryChanges } from '../lib/libraryEvents';

interface PlaylistSummary {
  id: string;
  title: string;
  description?: string | null;
  songIds: string[];
  isPublic: boolean;
  createdAt: string;
}
interface PlaylistDetail extends PlaylistSummary {
  songs: Song[];
}

const LIKED = '__liked__';
const dur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const field = 'w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-sm text-white focus:border-[#00ddfa] outline-none placeholder:text-[#bac9cd]/40';

export const PlaylistsView: React.FC = () => {
  const { user } = useAuth();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const signedIn = Boolean(user && user.role !== 'guest');

  const [lists, setLists] = useState<PlaylistSummary[] | null>(null);
  const [selected, setSelected] = useState<string>(LIKED);
  const [detail, setDetail] = useState<{ title: string; description?: string | null; songs: Song[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [refresh, setRefresh] = useState(0);

  const loadLists = () =>
    api
      .get<PlaylistSummary[]>('/api/playlists')
      .then(setLists)
      .catch((e) => setError(e.message));

  useEffect(() => {
    if (signedIn) loadLists();
  }, [signedIn]);

  useEffect(() => {
    if (!signedIn) return;
    setLoading(true);
    setError(null);
    setRenaming(false);
    const req =
      selected === LIKED
        ? api.get<{ song: Song }[]>('/api/user/likes').then((rows) => ({ title: tr('Liked songs'), description: tr('Songs you liked with ♥'), songs: rows.map((r) => r.song) }))
        : api.get<PlaylistDetail>(`/api/playlists/${selected}`).then((p) => ({ title: p.title, description: p.description, songs: p.songs }));
    req
      .then(setDetail)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selected, signedIn, lists?.length, refresh]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const p = await api.post<PlaylistSummary>('/api/playlists', { title: newTitle.trim() });
      setNewTitle('');
      setLists((l) => [...(l || []), p]);
      setSelected(p.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  // Removed from the list on screen at once; the server's answer then refreshes counts everywhere.
  const removeSong = async (songId: string) => {
    setDetail((d) => (d ? { ...d, songs: d.songs.filter((s) => s.id !== songId) } : d));
    if (selected === LIKED) {
      const r = await api.post<{ liked: boolean }>(`/api/songs/${songId}/like`).catch(() => null);
      if (r) emitLibraryChange({ kind: 'like', songId, liked: r.liked });
    } else {
      await api.del(`/api/playlists/${selected}/songs/${songId}`).catch(() => {});
      emitLibraryChange({ kind: 'playlist', playlistId: selected });
    }
  };
  useLibraryChanges((c) => {
    loadLists();
    // Reload the open list when it is the one that changed.
    if ((c.kind === 'like' && selected === LIKED) || (c.kind === 'playlist' && c.playlistId === selected)) setRefresh((n) => n + 1);
  });

  const rename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameText.trim()) return;
    const p = await api.patch<PlaylistSummary>(`/api/playlists/${selected}`, { title: renameText.trim() });
    setLists((l) => l?.map((x) => (x.id === p.id ? p : x)) || null);
    setDetail((d) => (d ? { ...d, title: p.title } : d));
    setRenaming(false);
  };

  const remove = async () => {
    if (!detail || !window.confirm(`Delete the playlist "${detail.title}"? The songs stay on Zema.`)) return;
    await api.del(`/api/playlists/${selected}`);
    setLists((l) => l?.filter((x) => x.id !== selected) || null);
    setSelected(LIKED);
  };

  const isPublic = Boolean(lists?.find((x) => x.id === selected)?.isPublic);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const setPublic = async (on: boolean) => {
    const p = await api.patch<PlaylistSummary>(`/api/playlists/${selected}`, { isPublic: on });
    setLists((l) => l?.map((x) => (x.id === p.id ? p : x)) || null);
  };
  const shareList = async () => {
    if (!detail) return;
    try {
      if (!isPublic) {
        if (!window.confirm(tr('Anyone with the link will be able to open this playlist. Share it?'))) return;
        await setPublic(true);
      }
      const r = await shareLink({ title: detail.title, text: `Listen to the playlist "${detail.title}" on Zema`, url: playlistPath(selected) });
      setShareMsg(r === 'copied' ? tr('Link copied') : r === 'failed' ? tr("Couldn't copy the link") : null);
      setTimeout(() => setShareMsg(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  if (!signedIn) {
    return (
      <div className="py-20 text-center space-y-3">
        <ListMusic className="w-10 h-10 mx-auto text-[#859397]" />
        <p className="text-white font-semibold">{tr('Sign in to make playlists')}</p>
        <p className="text-sm text-[#bac9cd]">{tr('Create a free account to save songs into your own playlists.')}</p>
      </div>
    );
  }

  const songs = detail?.songs || [];
  const playingHere = Boolean(currentSong && songs.some((s) => s.id === currentSong.id));

  return (
    <div className="space-y-6 pb-28">
      <header>
        <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">{tr('Playlists')}</h1>
        <p className="text-sm text-[#bac9cd] mt-1">
          {tr('Add the song that is playing with the')} <ListPlus className="inline w-4 h-4" aria-label={tr('Add to playlist')} /> {tr('button in the player.')}
        </p>
      </header>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

      <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-6">
        <aside className="space-y-3">
          <nav className="bg-[#1c1b1d] border border-white/10 rounded-2xl p-2" aria-label={tr('Your playlists')}>
            <button
              type="button"
              onClick={() => setSelected(LIKED)}
              aria-current={selected === LIKED ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm cursor-pointer ${selected === LIKED ? 'bg-[#00ddfa]/10 text-[#00ddfa] font-bold' : 'text-[#e5e1e4] hover:bg-white/5'}`}
            >
              <Heart className="w-4 h-4" /> {tr('Liked songs')}
            </button>
            {lists === null && <p className="px-3 py-2 text-xs text-[#859397]">{tr('Loading…')}</p>}
            {lists?.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p.id)}
                aria-current={selected === p.id ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm cursor-pointer ${selected === p.id ? 'bg-[#00ddfa]/10 text-[#00ddfa] font-bold' : 'text-[#e5e1e4] hover:bg-white/5'}`}
              >
                <ListMusic className="w-4 h-4 flex-shrink-0" />
                <span className="truncate flex-1">{p.title}</span>
                <span className="text-[11px] text-[#859397]">{p.songIds.length}</span>
              </button>
            ))}
          </nav>
          <form onSubmit={create} className="flex gap-2">
            <input className={field} value={newTitle} maxLength={120} onChange={(e) => setNewTitle(e.target.value)} placeholder={tr('New playlist name')} aria-label={tr('New playlist name')} />
            <button type="submit" disabled={!newTitle.trim()} aria-label={tr('Create playlist')} className="px-3 rounded-lg bg-[#00ddfa] text-[#001f25] disabled:opacity-40 cursor-pointer">
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </aside>

        <section className="bg-[#1c1b1d] border border-white/10 rounded-2xl p-6 min-h-[320px]">
          {loading && !detail ? (
            <p className="text-sm text-[#859397]">{tr('Loading…')}</p>
          ) : detail ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
                <div className="min-w-0">
                  {renaming ? (
                    <form onSubmit={rename} className="flex gap-2">
                      <input className={field} value={renameText} maxLength={120} onChange={(e) => setRenameText(e.target.value)} autoFocus aria-label={tr('Playlist name')} />
                      <button type="submit" className="px-4 rounded-lg bg-[#00ddfa] text-[#001f25] text-sm font-bold cursor-pointer">{tr('Save')}</button>
                    </form>
                  ) : (
                    <h2 className="text-2xl font-bold text-white truncate">{detail.title}</h2>
                  )}
                  <p className="text-xs text-[#859397] mt-1">
                    {songs.length} {songs.length === 1 ? tr('song') : tr('songs')} · {Math.round(songs.reduce((a, s) => a + (s.duration || 0), 0) / 60)} {tr('min')}
                    {detail.description ? ` · ${detail.description}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {songs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => (playingHere ? togglePlay() : playSong(songs[0], songs))}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold text-sm cursor-pointer"
                    >
                      {playingHere && isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                      {playingHere && isPlaying ? tr('Pause') : tr('Play')}
                    </button>
                  )}
                  {shareMsg && <span role="status" className="text-xs text-[#00ddfa]">{shareMsg}</span>}
                  {selected !== LIKED && !renaming && (
                    <>
                      {isPublic && (
                        <button type="button" onClick={() => setPublic(false).catch((e) => setError(e.message))} className="px-3 py-2 rounded-full text-xs font-bold bg-[#2a2a2c] text-[#bac9cd] hover:text-white cursor-pointer">
                          {tr('Make private')}
                        </button>
                      )}
                      <button type="button" onClick={shareList} aria-label={tr('Share playlist')} title={tr('Share playlist')} className="p-2.5 rounded-full bg-[#2a2a2c] text-[#bac9cd] hover:text-white cursor-pointer">
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => (setRenameText(detail.title), setRenaming(true))} aria-label={tr('Rename playlist')} title={tr('Rename')} className="p-2.5 rounded-full bg-[#2a2a2c] text-[#bac9cd] hover:text-white cursor-pointer">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={remove} aria-label={tr('Delete playlist')} title={tr('Delete playlist')} className="p-2.5 rounded-full bg-[#2a2a2c] text-[#bac9cd] hover:text-red-300 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {songs.length === 0 ? (
                <p className="text-sm text-[#859397] py-10 text-center border border-dashed border-white/10 rounded-xl">
                  {selected === LIKED ? tr('Tap ♥ in the player to like songs.') : tr('Empty. Play a song and tap the add-to-playlist button in the player to add it here.')}
                </p>
              ) : (
                <ul className="divide-y divide-white/5">
                  {songs.map((s, i) => {
                    const here = currentSong?.id === s.id;
                    return (
                      <li key={s.id} className="flex items-center gap-3 py-2.5">
                        <span className="w-6 text-right text-sm text-[#859397] tabular-nums">{i + 1}</span>
                        <img src={s.coverUrl} alt="" className="w-10 h-10 rounded-md object-cover" />
                        <button type="button" onClick={() => (here ? togglePlay() : playSong(s, songs))} className="flex-1 min-w-0 text-left cursor-pointer">
                          <p className={`font-semibold truncate ${here ? 'text-[#00ddfa]' : 'text-white'}`}>{s.title}</p>
                          <p className="text-xs text-[#859397] truncate">{s.artistName}</p>
                        </button>
                        <span className="text-xs text-[#859397] tabular-nums">{dur(s.duration)}</span>
                        <SongMenu song={s} />
                        <button
                          type="button"
                          onClick={() => removeSong(s.id)}
                          aria-label={selected === LIKED ? `Unlike ${s.title}` : `Remove ${s.title} from playlist`}
                          title={selected === LIKED ? 'Unlike' : tr('Remove from playlist')}
                          className="p-2 rounded-full text-[#859397] hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
};
