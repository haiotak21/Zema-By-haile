// Library: the signed-in person's own liked songs, playlists, followed artists and saved AI tracks.
import React, { useEffect, useState } from 'react';
import { Heart, ListMusic, Plus, Wand2 } from 'lucide-react';
import type { Artist, Playlist, Song } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { artistPath, goTo, playlistPath } from '../lib/useUrlTab';
import { SongRows } from '../components/SongRows';
import { DEFAULT_COVER } from '../lib/covers';
import { tr } from '../utils/tr';
import { useLibraryChanges } from '../lib/libraryEvents';
import { MosaicCover } from '../components/TrackListPage';

type Filter = 'all' | 'songs' | 'playlists' | 'artists' | 'ai';

export const LibraryView: React.FC = () => {
  const { playSong } = usePlayer();
  const { t } = useLanguage();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');

  const [liked, setLiked] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<(Playlist & { covers?: string[]; hasCustomCover?: boolean })[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [aiTracks, setAiTracks] = useState<Song[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refresh, setRefresh] = useState(0);
  useLibraryChanges(() => setRefresh((n) => n + 1)); // likes, playlists and follows stay current
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    if (refresh === 0) setLoading(true);
    setError(null);
    Promise.all([
      api.get<{ song: Song }[]>('/api/user/likes'),
      api.get<(Playlist & { covers?: string[]; hasCustomCover?: boolean })[]>('/api/playlists'),
      api.get<Artist[]>('/api/user/following'),
      api.get<{ id: string; title: string; model: string; createdAt: string; audioUrl: string }[]>('/api/ai/my-tracks'),
    ])
      .then(([l, p, a, ai]) => {
        if (cancelled) return;
        setLiked(l.map((x) => x.song));
        setPlaylists(p);
        setArtists(a);
        setAiTracks(
          ai.map((x) => ({
            id: `ai-${x.id}`,
            title: x.title,
            artistId: 'zema-ai',
            artistName: `Zema AI (${x.model})`,
            genre: 'AI',
            duration: 30,
            fileUrls: { '32k': x.audioUrl, '64k': x.audioUrl, '128k': x.audioUrl, '192k': x.audioUrl },
            coverUrl: DEFAULT_COVER,
            playCount: 0,
            approved: true,
            releaseDate: x.createdAt.slice(0, 10),
          }))
        );
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [signedIn, user?.id, refresh]);

  if (!signedIn) {
    return (
      <div className="py-20 text-center space-y-3">
        <Heart className="w-10 h-10 mx-auto text-[#859397]" />
        <p className="text-white font-semibold">{tr('Sign in to see your library')}</p>
        <p className="text-sm text-[#bac9cd]">{tr('Liked songs, playlists and the artists you follow are kept here.')}</p>
        <button type="button" onClick={() => goTo('/signup')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold text-sm cursor-pointer">{tr('Sign in or create an account')}</button>
      </div>
    );
  }

  const tabs: [Filter, string][] = [
    ['all', t('all')],
    ['songs', t('likedSongs')],
    ['playlists', t('playlists')],
    ['artists', t('artists')],
    ...(aiTracks.length ? [['ai', tr('AI tracks')] as [Filter, string]] : []),
  ];
  const show = (f: Filter) => filter === 'all' || filter === f;
  const empty = 'text-sm text-[#859397] py-6';

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{t('library')}</h1>
          <button type="button" onClick={() => goTo('/playlists')} className="flex items-center gap-2 bg-[#00ddfa] text-[#001f25] px-4 py-2.5 rounded-full font-bold text-sm cursor-pointer">
            <Plus className="w-4 h-4" /> {t('createPlaylist')}
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id} className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap cursor-pointer ${filter === id ? 'bg-[#00daf6] text-[#001f25]' : 'bg-[#201f22] text-[#bac9cd]'}`}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {loading ? (
        <p className={empty}>{tr('Loading…')}</p>
      ) : (
        <>
          {show('songs') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => goTo('/liked')} className="text-xl font-bold text-white hover:underline cursor-pointer">{t('likedSongs')} ({liked.length})</button>
                {liked.length > 0 && <button type="button" onClick={() => playSong(liked[0], liked)} className="px-5 py-2 rounded-full bg-[#00ddfa] text-[#001f25] font-bold text-sm cursor-pointer">{tr('Play')}</button>}
              </div>
              {liked.length ? <SongRows songs={filter === 'all' ? liked.slice(0, 5) : liked} /> : <p className={empty}>{tr('Tap ♥ in the player to like songs.')}</p>}
            </section>
          )}
          {show('playlists') && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-white">{t('playlists')}</h2>
              {playlists.length ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {playlists.map((p) => (
                    <button key={p.id} type="button" onClick={() => goTo(playlistPath(p.id))} className="text-left p-3 rounded-xl hover:bg-white/[0.06] cursor-pointer">
                      <MosaicCover covers={p.covers || []} custom={p.hasCustomCover ? p.coverUrl : null} className="w-full aspect-square rounded-lg mb-3 shadow-lg" />
                      <span className="block font-semibold text-white truncate">{p.title}</span>
                      <span className="block text-xs text-[#859397]">{tr(p.songIds.length === 1 ? '1 song' : '{n} songs', { n: p.songIds.length })}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className={empty}>{tr('No playlists yet.')}</p>
              )}
            </section>
          )}
          {show('artists') && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-white">{tr('Artists you follow')}</h2>
              {artists.length ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                  {artists.map((a) => (
                    <button key={a.id} type="button" onClick={() => goTo(artistPath(a.id))} className="text-center cursor-pointer group">
                      <img src={a.imageUrl} alt="" className="w-full aspect-square rounded-full object-cover border border-white/10 group-hover:border-[#00ddfa]/60" />
                      <span className="block mt-2 text-sm font-semibold text-white truncate">{a.stageName}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className={empty}>{tr('Follow artists to find them here and hear about new songs.')}</p>
              )}
            </section>
          )}
          {show('ai') && aiTracks.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-white flex items-center gap-2"><Wand2 className="w-5 h-5 text-amber-400" /> {tr('AI tracks')}</h2>
              <ul className="divide-y divide-white/5">
                {aiTracks.map((x) => (
                  <li key={x.id}><button type="button" onClick={() => playSong(x, aiTracks)} className="w-full text-left py-3 font-semibold text-white cursor-pointer hover:text-[#00ddfa]">{x.title}</button></li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
};
