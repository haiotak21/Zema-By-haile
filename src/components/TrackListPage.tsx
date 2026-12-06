// The big-header song list used by Liked Songs, playlists and albums: cover, title, play / shuffle /
// download, search and sort, and a table with album, date added and length (albums: plays and length).
// With `heroImage` the header is a full-width photo with the title over it. Zema colours throughout.
import React, { useMemo, useRef, useState, useEffect } from 'react';
import { ExplicitBadge } from './ExplicitBadge';
import { Play, Pause, Shuffle, ArrowDownCircle, CheckCircle2, Search, ListFilter, Check, Clock3, Heart, X, GripVertical, ListMusic } from 'lucide-react';
import type { Song } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { SongMenu } from './SongMenu';
import { albumPath, artistPath, goTo, isAlbum } from '../lib/useUrlTab';
import { fmtDuration } from './SongRows';
import { tr } from '../utils/tr';

export type SortKey = 'custom' | 'recent' | 'title' | 'artist' | 'album' | 'duration';
const SORT_LABELS: Record<SortKey, string> = {
  custom: 'Custom order',
  recent: 'Recently added',
  title: 'Title',
  artist: 'Artist',
  album: 'Album',
  duration: 'Duration',
};

/** "1 hr 35 min" / "12 min". */
export function totalLength(songs: Song[]): string {
  const sec = songs.reduce((a, s) => a + (s.duration || 0), 0);
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? tr('{h} hr {m} min', { h, m }) : tr('{n} min', { n: m });
}

/** "Today", "3 days ago", or "Sep 28, 2026". */
function fmtAdded(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400_000);
  if (days <= 0) return tr('Today');
  if (days === 1) return tr('Yesterday');
  if (days < 7) return tr('{n} days ago', { n: days });
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** A playlist cover: its own picture, or up to four song covers as a 2×2 mosaic. */
export const MosaicCover: React.FC<{ covers: string[]; custom?: string | null; className?: string }> = ({ covers, custom, className = '' }) => {
  if (custom) return <img src={custom} alt="" className={`object-cover ${className}`} />;
  if (covers.length >= 4)
    return (
      <span className={`grid grid-cols-2 grid-rows-2 overflow-hidden ${className}`}>
        {covers.slice(0, 4).map((c, i) => (
          <img key={i} src={c} alt="" className="w-full h-full object-cover" />
        ))}
      </span>
    );
  if (covers.length) return <img src={covers[0]} alt="" className={`object-cover ${className}`} />;
  return (
    <span className={`flex items-center justify-center bg-gradient-to-br from-[#2a2a2c] to-[#131315] ${className}`}>
      <ListMusic className="w-1/3 h-1/3 text-[#859397]" aria-hidden />
    </span>
  );
};

interface Props {
  kind: string;
  title: string;
  cover: React.ReactNode;
  meta: React.ReactNode;
  description?: string | null;
  /** Tailwind gradient stops for the header, e.g. "from-[#0b5866] via-[#0d2f36]". */
  gradient: string;
  songs: Song[];
  addedAt?: Record<string, string>;
  sortOptions: SortKey[];
  /** Remembers the chosen sort on this device under this name. */
  sortKey: string;
  /** Buttons after play / shuffle / download (share, ⋯). */
  actions?: React.ReactNode;
  /** A row under the buttons (Add, Name & details). */
  below?: React.ReactNode;
  /** Extra ⋯ menu items for a song (index is in the list's own order). */
  rowMenu?: (song: Song, index: number) => [string, () => void][];
  /** Liked Songs: a filled heart on each row that removes the like. */
  onUnlike?: (song: Song) => void;
  /** Drag to reorder (only in custom order with no search). */
  onReorder?: (ids: string[]) => void;
  empty: React.ReactNode;
  /** Full width under the app's padding (in the app) or a rounded card (on public pages). */
  bleed?: boolean;
  /** A wide photo behind the title (album pages); the cover then sits small beside the play button. */
  heroImage?: string;
  /** 'album': the table shows plays instead of album and date added. */
  columns?: 'playlist' | 'album';
  /** Shown under the songs (release date, more by the artist). */
  footer?: React.ReactNode;
}

export const TrackListPage: React.FC<Props> = ({
  kind,
  title,
  cover,
  meta,
  description,
  gradient,
  songs,
  addedAt = {},
  sortOptions,
  sortKey,
  actions,
  below,
  rowMenu,
  onUnlike,
  onReorder,
  empty,
  bleed = true,
  heroImage,
  columns = 'playlist',
  footer,
}) => {
  const { currentSong, isPlaying, playSong, togglePlay, isShuffle, toggleShuffle, offlineTracks, downloadProgress, downloadSong } = usePlayer();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');

  const [sort, setSortState] = useState<SortKey>(() => {
    const saved = localStorage.getItem(`zema_sort_${sortKey}`) as SortKey | null;
    return saved && sortOptions.includes(saved) ? saved : sortOptions[0];
  });
  const setSort = (k: SortKey) => {
    setSortState(k);
    localStorage.setItem(`zema_sort_${sortKey}`, k);
  };
  const [sortOpen, setSortOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const sortBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sortOpen) return;
    const close = (e: Event) => !(e.target instanceof Node && sortBox.current?.contains(e.target)) && setSortOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [sortOpen]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q
      ? songs.filter((s) => [s.title, s.amharicTitle, s.artistName, s.albumTitle].some((x) => x?.toLowerCase().includes(q)))
      : [...songs];
    const by = (f: (s: Song) => string | number) => (a: Song, b: Song) => {
      const x = f(a);
      const y = f(b);
      return typeof x === 'number' ? (x as number) - (y as number) : String(x).localeCompare(String(y));
    };
    if (sort === 'recent') list.sort((a, b) => (addedAt[b.id] || '').localeCompare(addedAt[a.id] || ''));
    if (sort === 'title') list.sort(by((s) => s.title.toLowerCase()));
    if (sort === 'artist') list.sort(by((s) => s.artistName.toLowerCase()));
    if (sort === 'album') list.sort(by((s) => (s.albumTitle || '').toLowerCase()));
    if (sort === 'duration') list.sort(by((s) => s.duration || 0));
    return list;
  }, [songs, sort, query, addedAt]);

  const playingHere = Boolean(currentSong && songs.some((s) => s.id === currentSong.id));
  const playAll = () => {
    if (playingHere) return togglePlay();
    if (!shown.length) return;
    const first = isShuffle ? shown[Math.floor(Math.random() * shown.length)] : shown[0];
    playSong(first, shown);
  };

  // Download every song in the list (one after another, so a slow connection isn't flooded).
  const downloaded = new Set(offlineTracks.map((t) => t.song.id));
  const missing = songs.filter((s) => !downloaded.has(s.id));
  const downloading = songs.filter((s) => downloadProgress[s.id] !== undefined).length;
  const [downloadAll, setDownloadAll] = useState(false);
  const startDownloads = async () => {
    if (downloadAll || !missing.length) return;
    setDownloadAll(true);
    try {
      for (const s of missing) await downloadSong(s).catch(() => {});
    } finally {
      setDownloadAll(false);
    }
  };

  // Drag to reorder.
  const canDrag = Boolean(onReorder) && sort === 'custom' && !query.trim();
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const drop = (to: number) => {
    if (dragFrom === null || dragFrom === to || !onReorder) return;
    const ids = songs.map((s) => s.id);
    const [moved] = ids.splice(dragFrom, 1);
    ids.splice(to, 0, moved);
    onReorder(ids);
  };

  const titleSize = title.length <= 14 ? 'text-5xl sm:text-6xl lg:text-8xl' : title.length <= 28 ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-3xl sm:text-4xl lg:text-5xl';
  const albumCols = columns === 'album';
  const cols = albumCols
    ? 'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[2rem_minmax(0,1fr)_9rem_7.5rem]'
    : 'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[2rem_minmax(0,1.6fr)_minmax(0,1fr)_8.5rem_7.5rem]';
  const heroTitle = title.length <= 14 ? 'text-5xl sm:text-7xl lg:text-8xl xl:text-9xl' : title.length <= 28 ? 'text-4xl sm:text-6xl lg:text-7xl' : 'text-3xl sm:text-5xl lg:text-6xl';
  const iconBtn = 'text-[#bac9cd] hover:text-white hover:scale-105 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className={`pb-16 ${bleed ? '-mx-4 md:-mx-8' : ''}`}>
      {/* Header */}
      {heroImage ? (
        <header className={`relative overflow-hidden min-h-[340px] sm:min-h-[400px] lg:min-h-[460px] flex items-end bg-[#1c1b1d] ${bleed ? '' : 'rounded-t-2xl'}`}>
          <img src={heroImage} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_30%]" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent" />
          <div className="relative w-full px-4 md:px-8 pt-24 pb-6 sm:pb-8 space-y-2 sm:space-y-3 min-w-0">
            <p className="text-sm font-semibold text-white/90 drop-shadow">{kind}</p>
            <h1 className={`${heroTitle} font-black text-white tracking-tight leading-[0.92] break-words drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)]`}>{title}</h1>
            {description && <p className="text-sm sm:text-base text-white/85 line-clamp-2 max-w-2xl drop-shadow">{description}</p>}
            <div className="text-sm text-white/90 drop-shadow">{meta}</div>
          </div>
        </header>
      ) : (
      <header className={`bg-gradient-to-b ${gradient} to-[#131315] px-4 md:px-8 pt-8 pb-6 ${bleed ? '' : 'rounded-t-2xl'}`}>
        <div className="flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-7">
          <div className="w-44 h-44 sm:w-52 sm:h-52 lg:w-60 lg:h-60 shrink-0 rounded-xl overflow-hidden shadow-[0_12px_50px_rgba(0,0,0,0.55)] mx-auto sm:mx-0">{cover}</div>
          <div className="min-w-0 space-y-2 sm:space-y-3">
            <p className="text-sm font-semibold text-white/90">{kind}</p>
            <h1 className={`${titleSize} font-black text-white tracking-tight leading-[0.95] break-words`}>{title}</h1>
            {description && <p className="text-sm text-white/70 line-clamp-2 max-w-2xl">{description}</p>}
            <p className="text-sm text-white/80">{meta}</p>
          </div>
        </div>
      </header>
      )}

      {/* Buttons */}
      <div className={`px-4 md:px-8 pt-5 pb-3 bg-gradient-to-b ${heroImage ? `${gradient} to-transparent` : 'from-black/25 to-transparent'}`}>
        <div className="flex items-center gap-5 sm:gap-6 flex-wrap">
          <button
            type="button"
            onClick={playAll}
            disabled={!songs.length}
            aria-label={tr(playingHere && isPlaying ? 'Pause' : 'Play')}
            className="w-14 h-14 rounded-full bg-[#00ddfa] hover:bg-[#33e6ff] hover:scale-105 transition text-[#001f25] flex items-center justify-center shadow-lg shadow-[#00ddfa]/20 cursor-pointer disabled:opacity-40"
          >
            {playingHere && isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
          </button>
          {heroImage && <span className="hidden sm:block w-12 h-12 rounded-md overflow-hidden ring-2 ring-white/30 shadow-lg shrink-0">{cover}</span>}
          <button type="button" onClick={toggleShuffle} aria-pressed={isShuffle} title={tr('Shuffle')} aria-label={tr('Shuffle')} className={`relative ${isShuffle ? 'text-[#00ddfa]' : iconBtn}`}>
            <Shuffle className="w-7 h-7" />
            {isShuffle && <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#00ddfa]" />}
          </button>
          {signedIn && songs.length > 0 && (
            <button
              type="button"
              onClick={startDownloads}
              disabled={!missing.length || downloadAll}
              title={tr(!missing.length ? 'Downloaded — plays without internet' : 'Download to listen offline')}
              aria-label={tr(!missing.length ? 'Downloaded' : 'Download to listen offline')}
              className={!missing.length ? 'text-[#00ddfa]' : `${iconBtn} relative`}
            >
              {!missing.length ? <CheckCircle2 className="w-8 h-8" /> : <ArrowDownCircle className="w-8 h-8" />}
              {downloadAll && <span className="absolute -right-8 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#00ddfa] tabular-nums">{songs.length - missing.length}/{songs.length}{downloading ? '…' : ''}</span>}
            </button>
          )}
          {actions}
          <div className="ml-auto flex items-center gap-3">
            {searchOpen ? (
              <div className="flex items-center gap-2 bg-white/10 rounded-md px-2 h-9">
                <Search className="w-4 h-4 text-[#bac9cd]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={tr('Search in this list')}
                  aria-label={tr('Search in this list')}
                  className="bg-transparent outline-none text-sm text-white w-36 sm:w-48 placeholder:text-[#859397]"
                />
                <button type="button" onClick={() => (setQuery(''), setSearchOpen(false))} aria-label={tr('Close')} className="text-[#859397] hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setSearchOpen(true)} aria-label={tr('Search in this list')} className={iconBtn}>
                <Search className="w-5 h-5" />
              </button>
            )}
            <div ref={sortBox} className="relative">
              <button type="button" onClick={() => setSortOpen((v) => !v)} aria-expanded={sortOpen} className="flex items-center gap-2 text-sm text-[#bac9cd] hover:text-white cursor-pointer">
                <span className="hidden sm:inline">{tr(SORT_LABELS[sort])}</span>
                <ListFilter className="w-5 h-5" />
              </button>
              {sortOpen && (
                <div role="menu" className="absolute right-0 top-full mt-2 z-30 w-52 bg-[#2a2a2c] border border-white/10 rounded-lg shadow-2xl py-1">
                  <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#859397]">{tr('Sort by')}</p>
                  {sortOptions.map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="menuitemradio"
                      aria-checked={sort === k}
                      onClick={() => (setSort(k), setSortOpen(false))}
                      className={`w-full flex items-center justify-between px-3 h-9 text-sm cursor-pointer hover:bg-white/5 ${sort === k ? 'text-[#00ddfa]' : 'text-[#e5e1e4]'}`}
                    >
                      {tr(SORT_LABELS[k])}
                      {sort === k && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {below && <div className="mt-5 flex flex-wrap gap-3">{below}</div>}
      </div>

      {/* Songs */}
      <div className="px-2 md:px-6">
        {songs.length === 0 ? (
          <div className="px-2 py-10">{empty}</div>
        ) : (
          <>
            <div className={`grid ${cols} gap-4 items-center px-3 md:px-4 h-9 text-sm text-[#859397] border-b border-white/10 mb-2`}>
              <span className="hidden md:block text-right">#</span>
              <span>{tr('Title')}</span>
              {albumCols ? (
                <span className="hidden md:block text-right">{tr('Plays')}</span>
              ) : (
                <>
                  <span className="hidden md:block">{tr('Album')}</span>
                  <span className="hidden md:block">{tr('Date added')}</span>
                </>
              )}
              <span className="flex justify-end pr-10" aria-label={tr('Length')}>
                <Clock3 className="w-4 h-4" />
              </span>
            </div>
            {shown.length === 0 && <p className="px-4 py-8 text-sm text-[#859397]">{tr('No songs match “{q}”.', { q: query })}</p>}
            <ol>
              {shown.map((s, i) => {
                const here = currentSong?.id === s.id;
                const index = songs.indexOf(s);
                return (
                  <li
                    key={s.id}
                    draggable={canDrag}
                    onDragStart={() => setDragFrom(index)}
                    onDragOver={(e) => {
                      if (!canDrag) return;
                      e.preventDefault();
                      setDragOver(index);
                    }}
                    onDragEnd={() => (setDragFrom(null), setDragOver(null))}
                    onDrop={(e) => {
                      e.preventDefault();
                      drop(index);
                      setDragFrom(null);
                      setDragOver(null);
                    }}
                    onClick={() => (here ? togglePlay() : playSong(s, shown))}
                    className={`group grid ${cols} gap-4 items-center px-3 md:px-4 py-2 rounded-md cursor-pointer hover:bg-white/[0.07] ${here ? 'bg-white/[0.05]' : ''} ${
                      dragOver === index && dragFrom !== index ? 'border-t-2 border-[#00ddfa]' : 'border-t-2 border-transparent'
                    }`}
                  >
                    <span className="hidden md:flex justify-end text-[#859397] tabular-nums">
                      {here && isPlaying ? (
                        <Pause className="w-4 h-4 fill-[#00ddfa] text-[#00ddfa]" />
                      ) : (
                        <>
                          <span className={`group-hover:hidden ${here ? 'text-[#00ddfa]' : ''}`}>{i + 1}</span>
                          <Play className="w-4 h-4 fill-white text-white hidden group-hover:block" />
                        </>
                      )}
                    </span>
                    <span className="flex items-center gap-3 min-w-0">
                      {canDrag && <GripVertical className="w-4 h-4 text-[#859397] opacity-0 group-hover:opacity-100 shrink-0 -ml-2 hidden md:block cursor-grab" aria-hidden />}
                      <img src={s.coverUrl} alt="" loading="lazy" className="w-10 h-10 rounded object-cover shrink-0" />
                      <span className="min-w-0">
                        <span className={`block truncate font-medium ${here ? 'text-[#00ddfa]' : 'text-white'}`}>
                          {s.title}
                          {s.amharicTitle && !s.title.includes(s.amharicTitle) && <span className="text-[#859397] font-normal"> · {s.amharicTitle}</span>}
                        </span>
                        <span className="flex items-center gap-1.5 min-w-0">
                          {s.explicit && <ExplicitBadge />}
                          <button
                            type="button"
                            onClick={(e) => (e.stopPropagation(), goTo(artistPath(s.artistId)))}
                            className="block truncate text-sm text-[#859397] hover:text-white hover:underline cursor-pointer text-left max-w-full"
                          >
                            {s.artistName}
                          </button>
                        </span>
                      </span>
                    </span>
                    {albumCols ? (
                      <span className="hidden md:block text-right text-sm text-[#859397] tabular-nums">{(s.playCount || 0).toLocaleString()}</span>
                    ) : (
                    <>
                    <span className="hidden md:block min-w-0">
                      {isAlbum(s.albumTitle) ? (
                        <button type="button" onClick={(e) => (e.stopPropagation(), goTo(albumPath(s.id)))} className="truncate text-sm text-[#859397] hover:text-white hover:underline cursor-pointer text-left max-w-full block">
                          {s.albumTitle}
                        </button>
                      ) : (
                        <span className="text-sm text-[#859397]">{tr('Single')}</span>
                      )}
                    </span>
                    <span className="hidden md:block text-sm text-[#859397]">{fmtAdded(addedAt[s.id])}</span>
                    </>
                    )}
                    <span className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      {onUnlike && (
                        <button type="button" onClick={() => onUnlike(s)} aria-label={tr('Remove from liked songs')} title={tr('Remove from liked songs')} className="text-[#00ddfa] hover:scale-110 transition cursor-pointer">
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      )}
                      <span className="text-sm text-[#859397] tabular-nums w-10 text-right">{fmtDuration(s.duration)}</span>
                      <SongMenu song={s} extra={rowMenu?.(s, index)} />
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
      {footer}
    </div>
  );
};
