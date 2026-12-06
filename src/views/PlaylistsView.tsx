// /playlists: Liked Songs and the person's own playlists as tiles, and a quick way to make a new one.
import React, { useEffect, useState } from 'react';
import { ListMusic, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { goTo, playlistPath } from '../lib/useUrlTab';
import { MosaicCover } from '../components/TrackListPage';
import { LikedCover } from './LikedSongsPage';
import { tr } from '../utils/tr';
import { emitLibraryChange, useLibraryChanges } from '../lib/libraryEvents';

interface PlaylistTile {
  id: string;
  title: string;
  songIds: string[];
  isPublic: boolean;
  coverUrl?: string;
  hasCustomCover: boolean;
  covers: string[];
}

export const PlaylistsView: React.FC = () => {
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const [lists, setLists] = useState<PlaylistTile[] | null>(null);
  const [likedCount, setLikedCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useLibraryChanges(() => setRefresh((n) => n + 1));

  useEffect(() => {
    if (!signedIn) return;
    api.get<PlaylistTile[]>('/api/playlists').then(setLists).catch((e) => setError(e.message));
    api.get<unknown[]>('/api/user/likes').then((l) => setLikedCount(l.length)).catch(() => {});
  }, [signedIn, refresh]);

  const create = async () => {
    setCreating(true);
    try {
      const n = (lists?.length || 0) + 1;
      const p = await api.post<{ id: string }>('/api/playlists', { title: tr('My playlist #{n}', { n }) });
      emitLibraryChange({ kind: 'playlist' });
      goTo(playlistPath(p.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCreating(false);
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

  const tile = 'text-left p-3 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer group';
  return (
    <div className="space-y-6 pb-28">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">{tr('Playlists')}</h1>
        <button type="button" onClick={create} disabled={creating} className="flex items-center gap-2 bg-[#00ddfa] text-[#001f25] px-4 py-2.5 rounded-full font-bold text-sm cursor-pointer disabled:opacity-60">
          <Plus className="w-4 h-4" /> {tr('Create playlist')}
        </button>
      </header>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
        <button type="button" onClick={() => goTo('/liked')} className={`${tile} col-span-2 sm:col-span-1`}>
          <LikedCover className="w-full aspect-square rounded-lg shadow-lg" iconClass="w-1/4 h-1/4" />
          <span className="block mt-3 font-bold text-white truncate">{tr('Liked Songs')}</span>
          <span className="block text-sm text-[#859397]">
            {tr('Playlist')} · {likedCount === null ? '…' : tr(likedCount === 1 ? '1 song' : '{n} songs', { n: likedCount })}
          </span>
        </button>
        {lists === null && <p className="text-sm text-[#859397] p-3">{tr('Loading…')}</p>}
        {lists?.map((p) => (
          <button key={p.id} type="button" onClick={() => goTo(playlistPath(p.id))} className={tile}>
            <MosaicCover covers={p.covers} custom={p.hasCustomCover ? p.coverUrl : null} className="w-full aspect-square rounded-lg shadow-lg" />
            <span className="block mt-3 font-bold text-white truncate">{p.title}</span>
            <span className="block text-sm text-[#859397] truncate">
              {tr(p.isPublic ? 'Public playlist' : 'Private playlist')} · {tr(p.songIds.length === 1 ? '1 song' : '{n} songs', { n: p.songIds.length })}
            </span>
          </button>
        ))}
        <button type="button" onClick={create} disabled={creating} className={tile}>
          <span className="w-full aspect-square rounded-lg border-2 border-dashed border-white/15 group-hover:border-[#00ddfa]/60 flex items-center justify-center">
            <Plus className="w-10 h-10 text-[#859397] group-hover:text-[#00ddfa]" />
          </span>
          <span className="block mt-3 font-bold text-white">{tr('Create playlist')}</span>
          <span className="block text-sm text-[#859397]">{tr('Name it and add songs')}</span>
        </button>
      </div>
    </div>
  );
};
