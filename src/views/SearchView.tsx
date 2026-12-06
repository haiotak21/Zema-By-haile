// Search & browse on real data. Typing uses the phonetic search (Ge'ez ↔ Latin, typos); with no query
import { PromoBanner } from '../components/PromoBanner';
// you can browse genres from the catalog, popular artists and new releases.
import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, Heart, X } from 'lucide-react';
import type { Song, Artist } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { artistPath } from '../lib/useUrlTab';
import { SongMenu } from '../components/SongMenu';
import { tr } from '../utils/tr';
import { emitLibraryChange, useLibraryChanges } from '../lib/libraryEvents';

interface SearchViewProps {
  query: string;
  setQuery: (q: string) => void;
}

// Recent searches belong to one person: each account (and guests) has its own list on this device.
const recentKeyFor = (userId: string | null) => `zema_recent_searches:${userId ?? 'guest'}`;
const loadRecent = (key: string): string[] => {
  try {
    localStorage.removeItem('zema_recent_searches'); // the old list shared by everyone on this browser
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
};
const dur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const goTo = (path: string) => {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};
const GENRE_COLORS = ['#00ddfa', '#FFD700', '#ff8a65', '#ba68c8', '#4db6ac', '#90caf9', '#f06292', '#aed581'];

export const SearchView: React.FC<SearchViewProps> = ({ query, setQuery }) => {
  const { playSong, currentSong, isPlaying, togglePlay } = usePlayer();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');

  const [catalog, setCatalog] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [results, setResults] = useState<{ songs: Song[]; artists: Artist[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [genre, setGenre] = useState<string | null>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const RECENT_KEY = recentKeyFor(signedIn ? user!.id : null);
  const [recent, setRecent] = useState<string[]>(() => loadRecent(RECENT_KEY));
  useEffect(() => setRecent(loadRecent(RECENT_KEY)), [RECENT_KEY]);

  // Catalog for browsing (genres, new releases) and artists.
  useEffect(() => {
    api.get<Song[]>('/api/songs?limit=200').then((s) => setCatalog(Array.isArray(s) ? s : [])).catch(() => {});
    api.get<Artist[]>('/api/artists').then((a) => setArtists(Array.isArray(a) ? a : [])).catch(() => {});
  }, []);

  // The signed-in user's real likes.
  useEffect(() => {
    if (!signedIn) return setLiked(new Set());
    api
      .get<{ songId: string }[]>('/api/user/likes')
      .then((rows) => setLiked(new Set(rows.map((r) => r.songId))))
      .catch(() => {});
  }, [signedIn]);

  // Smart search, debounced; remembers the search once results come back.
  useEffect(() => {
    const q = query.trim();
    if (!q) return setResults(null);
    setSearching(true);
    const t = setTimeout(() => {
      api
        .get<{ songs: Song[]; artists: Artist[] }>(`/api/search?q=${encodeURIComponent(q)}`)
        .then((r) => {
          setResults({ songs: r.songs || [], artists: r.artists || [] });
          if (q.length >= 2 && (r.songs?.length || r.artists?.length)) {
            setRecent((prev) => {
              const next = [q, ...prev.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8);
              localStorage.setItem(RECENT_KEY, JSON.stringify(next));
              return next;
            });
          }
        })
        .catch(() => setResults({ songs: [], artists: [] }))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  useLibraryChanges((c) =>
    c.kind === 'like' &&
    setLiked((prev) => {
      const next = new Set(prev);
      c.liked ? next.add(c.songId) : next.delete(c.songId);
      return next;
    })
  );

  const toggleLike = async (e: React.MouseEvent, songId: string) => {
    e.stopPropagation();
    if (!signedIn) return;
    setLiked((prev) => {
      const next = new Set(prev);
      next.has(songId) ? next.delete(songId) : next.add(songId);
      return next;
    });
    try {
      const r = await api.post<{ liked: boolean }>(`/api/songs/${songId}/like`);
      emitLibraryChange({ kind: 'like', songId, liked: r.liked });
      setLiked((prev) => {
        const next = new Set(prev);
        r.liked ? next.add(songId) : next.delete(songId);
        return next;
      });
    } catch {
      // keep what we showed; the next load corrects it
    }
  };

  const removeRecent = (tag: string) =>
    setRecent((prev) => {
      const next = prev.filter((x) => x !== tag);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });

  const genres = useMemo(() => {
    const m = new Map<string, Song[]>();
    for (const s of catalog) if (s.genre) m.set(s.genre, [...(m.get(s.genre) || []), s]);
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [catalog]);
  const newReleases = useMemo(() => [...catalog].sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || '')).slice(0, 8), [catalog]);
  const popularArtists = useMemo(() => [...artists].sort((a, b) => (b.totalPlays || 0) - (a.totalPlays || 0)).slice(0, 8), [artists]);
  const q = query.trim();
  const genreSongs = genre ? catalog.filter((s) => s.genre === genre) : [];

  const SongList: React.FC<{ songs: Song[] }> = ({ songs }) => (
    <ul className="divide-y divide-white/5 bg-[#1c1b1d] border border-white/10 rounded-2xl overflow-hidden">
      {songs.map((s) => {
        const here = currentSong?.id === s.id;
        return (
          <li key={s.id}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => (here ? togglePlay() : playSong(s, songs))}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), here ? togglePlay() : playSong(s, songs))}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 cursor-pointer"
            >
              <div className="relative w-11 h-11 flex-shrink-0">
                <img src={s.coverUrl} alt="" className="w-11 h-11 rounded-md object-cover" />
                {here && (
                  <span className="absolute inset-0 bg-black/50 rounded-md flex items-center justify-center text-[#00ddfa]">
                    {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-semibold truncate ${here ? 'text-[#00ddfa]' : 'text-white'}`}>{s.title}</p>
                <p className="text-xs text-[#859397] truncate">
                  {s.artistName}
                  {s.amharicTitle && !s.title.includes(s.amharicTitle) ? ` · ${s.amharicTitle}` : ''}
                </p>
              </div>
              <span className="text-xs text-[#859397] tabular-nums hidden sm:block">{dur(s.duration)}</span>
              {signedIn && (
                <button
                  type="button"
                  onClick={(e) => toggleLike(e, s.id)}
                  aria-pressed={liked.has(s.id)}
                  aria-label={liked.has(s.id) ? `Unlike ${s.title}` : `Like ${s.title}`}
                  className={`p-2 rounded-full cursor-pointer ${liked.has(s.id) ? 'text-red-500' : 'text-[#859397] hover:text-white'}`}
                >
                  <Heart className="w-4 h-4" fill={liked.has(s.id) ? 'currentColor' : 'none'} />
                </button>
              )}
              <SongMenu song={s} />
            </div>
          </li>
        );
      })}
    </ul>
  );

  const ArtistGrid: React.FC<{ list: Artist[] }> = ({ list }) => (
    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4">
      {list.map((a) => (
        <button key={a.id} type="button" onClick={() => goTo(artistPath(a.id))} className="text-center group cursor-pointer">
          <img src={a.imageUrl} alt="" className="w-full aspect-square rounded-full object-cover border border-white/10 group-hover:border-[#00ddfa]/60" />
          <p className="mt-2 text-sm font-semibold text-white truncate">{a.stageName}</p>
          <p className="text-[11px] text-[#859397]">{a.followers.toLocaleString()} {a.followers === 1 ? tr('follower') : tr('followers')}</p>
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-8 pb-28">
      {/* The search box itself is in the top bar (shared query). */}
      <header className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight break-words line-clamp-2">{q ? `Results for "${q}"` : tr('Search')}</h1>
          {!q && <p className="text-sm text-[#bac9cd] mt-1">{tr('Type in the box above — Amharic or Latin letters, even with typos.')}</p>}
        </div>
        {q && (
          <button type="button" onClick={() => setQuery('')} className="flex items-center gap-1 text-sm text-[#859397] hover:text-white cursor-pointer">
            <X className="w-4 h-4" /> {tr('Clear search')}
          </button>
        )}
      </header>
      {/* While browsing (not while looking at results). */}
      {!q && <PromoBanner placement="search" />}

      {q ? (
        <>
          {searching && !results && <p className="text-sm text-[#859397]">{tr('Searching…')}</p>}
          {results && results.songs.length === 0 && results.artists.length === 0 && (
            <p className="text-[#bac9cd] break-words">
              Nothing found for "<strong className="text-white">{q.length > 60 ? `${q.slice(0, 60)}…` : q}</strong>". Try another spelling — Amharic and Latin letters both work.
            </p>
          )}
          {results && results.artists.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-white">{tr('Artists')}</h2>
              <ArtistGrid list={results.artists.slice(0, 4)} />
            </section>
          )}
          {results && results.songs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-white">{tr('Songs')}</h2>
              <SongList songs={results.songs} />
            </section>
          )}
        </>
      ) : genre ? (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setGenre(null)} className="text-sm text-[#00ddfa] hover:underline cursor-pointer">{tr('← All genres')}</button>
            <h2 className="text-2xl font-bold text-white">{genre}</h2>
            <span className="text-sm text-[#859397]">{genreSongs.length} {tr('songs')}</span>
          </div>
          <SongList songs={genreSongs} />
        </section>
      ) : (
        <>
          {recent.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">{tr('Recent searches')}</h2>
                <button type="button" onClick={() => (setRecent([]), localStorage.removeItem(RECENT_KEY))} className="text-xs text-[#859397] hover:text-white cursor-pointer">{tr('Clear')}</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <span key={r} className="flex items-center gap-1 pl-3 pr-1 py-1 rounded-full bg-[#1c1b1d] border border-white/10 text-sm max-w-full">
                    <button type="button" onClick={() => setQuery(r)} className="text-[#e5e1e4] hover:text-[#00ddfa] cursor-pointer truncate max-w-[16rem]">{r}</button>
                    <button type="button" onClick={() => removeRecent(r)} aria-label={`Remove ${r}`} className="p-1 text-[#859397] hover:text-white cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </section>
          )}

          {genres.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-white">{tr('Browse by genre')}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {genres.map(([g, list], i) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenre(g)}
                    className="relative h-24 rounded-2xl overflow-hidden text-left p-4 cursor-pointer group"
                    style={{ background: `linear-gradient(135deg, ${GENRE_COLORS[i % GENRE_COLORS.length]}33, #1c1b1d)` }}
                  >
                    <span className="relative z-10 font-bold text-white text-lg">{g}</span>
                    <span className="relative z-10 block text-xs text-[#bac9cd]">{list.length} {list.length === 1 ? tr('song') : tr('songs')}</span>
                    <img src={list[0].coverUrl} alt="" className="absolute -right-3 -bottom-3 w-20 h-20 rounded-lg object-cover rotate-12 opacity-80 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {popularArtists.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-white">{tr('Popular artists')}</h2>
              <ArtistGrid list={popularArtists.slice(0, 6)} />
            </section>
          )}

          {newReleases.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-white">{tr('New releases')}</h2>
              <SongList songs={newReleases} />
            </section>
          )}

          {catalog.length === 0 && <p className="text-[#859397]">{tr('No songs have been published yet.')}</p>}
        </>
      )}
    </div>
  );
};
