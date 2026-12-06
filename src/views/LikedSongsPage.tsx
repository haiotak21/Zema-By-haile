// /liked: every song the person liked with ♥, newest first.
import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import type { Song } from '../types';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { goTo } from '../lib/useUrlTab';
import { TrackListPage, totalLength } from '../components/TrackListPage';
import { emitLibraryChange, useLibraryChanges } from '../lib/libraryEvents';
import { tr } from '../utils/tr';

export const LikedCover: React.FC<{ className?: string; iconClass?: string }> = ({ className = 'w-full h-full', iconClass = 'w-1/3 h-1/3' }) => (
  <span className={`flex items-center justify-center bg-gradient-to-br from-[#00ddfa] via-[#0a8fa3] to-[#FFD700] ${className}`}>
    <Heart className={`${iconClass} fill-white text-white drop-shadow-lg`} />
  </span>
);

export const LikedSongsPage: React.FC = () => {
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [addedAt, setAddedAt] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  useLibraryChanges((c) => c.kind === 'like' && setRefresh((n) => n + 1));

  useEffect(() => {
    if (!signedIn) return;
    api
      .get<{ songId: string; createdAt: string; song: Song }[]>('/api/user/likes')
      .then((rows) => {
        setSongs(rows.map((r) => r.song));
        setAddedAt(Object.fromEntries(rows.map((r) => [r.songId, r.createdAt])));
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [signedIn, user?.id, refresh]);

  if (!signedIn)
    return (
      <div className="py-20 text-center space-y-3">
        <Heart className="w-10 h-10 mx-auto text-[#859397]" />
        <p className="text-white font-semibold">{tr('Sign in to see your liked songs')}</p>
        <button type="button" onClick={() => goTo('/signin')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold text-sm cursor-pointer">
          {tr('Sign in')}
        </button>
      </div>
    );
  if (error) return <p role="alert" className="text-red-300 py-10">{error}</p>;
  if (!songs) return <p className="text-[#859397] py-10">{tr('Loading…')}</p>;

  const unlike = async (s: Song) => {
    setSongs((list) => list?.filter((x) => x.id !== s.id) ?? null); // gone at once
    const r = await api.post<{ liked: boolean }>(`/api/songs/${s.id}/like`).catch(() => null);
    if (r) emitLibraryChange({ kind: 'like', songId: s.id, liked: r.liked });
  };

  return (
    <TrackListPage
      kind={tr('Playlist')}
      title={tr('Liked Songs')}
      cover={<LikedCover />}
      gradient="from-[#0a6878] via-[#0c3940]"
      meta={
        <>
          <span className="font-bold text-white">{user!.name}</span> • {tr(songs.length === 1 ? '1 song' : '{n} songs', { n: songs.length })}
          {songs.length > 0 && `, ${totalLength(songs)}`}
        </>
      }
      songs={songs}
      addedAt={addedAt}
      sortKey="liked"
      sortOptions={['recent', 'title', 'artist', 'album', 'duration']}
      onUnlike={unlike}
      empty={
        <div className="text-center py-10 space-y-3">
          <Heart className="w-10 h-10 mx-auto text-[#859397]" />
          <p className="text-white font-semibold">{tr('Songs you like will appear here')}</p>
          <p className="text-sm text-[#bac9cd]">{tr('Save songs by tapping the heart in the player.')}</p>
          <button type="button" onClick={() => goTo('/search')} className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-sm cursor-pointer">
            {tr('Find songs')}
          </button>
        </div>
      }
    />
  );
};
