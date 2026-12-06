// An artist: a big photo with the name over it and Play / Follow, then rows that scroll sideways —
// Top Songs (three rows at a time), Albums, Singles & EPs and similar artists — and an About card.
// Used inside the app for signed-in listeners and on the public /artist/<id> page for everyone else.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExplicitBadge } from '../components/ExplicitBadge';
import { ChevronLeft, Info, Pause, Play, Share2, UserPlus, Check, BadgeCheck, HandCoins } from 'lucide-react';
import type { Artist, Song } from '../types';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { albumPath, artistPath, isAlbum, routeParam } from '../lib/useUrlTab';
import { shareLink } from '../lib/share';
import { Shelf, MediaCard } from '../components/home/Shelf';
import { SongMenu } from '../components/SongMenu';
import { SongRows } from '../components/SongRows';
import { TipDialog, type TipInfo } from '../components/TipDialog';
import { tr } from '../utils/tr';

const year = (s: Song) => s.releaseDate?.slice(0, 4) || '';

export const ArtistDetailPage: React.FC<{ onNavigate: (to: string) => void; bleed?: boolean }> = ({ onNavigate, bleed = true }) => {
  const id = routeParam();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const [artist, setArtist] = useState<Artist | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [others, setOthers] = useState<Artist[]>([]);
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');
  const [following, setFollowing] = useState<boolean | null>(null);
  const [followBusy, setFollowBusy] = useState(false);
  const [tipInfo, setTipInfo] = useState<TipInfo | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [allSongs, setAllSongs] = useState(false);
  const [bioOpen, setBioOpen] = useState(false);
  const about = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!id) return setState('missing');
    let cancelled = false;
    setState('loading');
    setAllSongs(false);
    setBioOpen(false);
    Promise.all([api.get<Artist>(`/api/artists/${encodeURIComponent(id)}`), api.get<Song[]>(`/api/songs?artistId=${encodeURIComponent(id)}`)])
      .then(([a, s]) => {
        if (cancelled) return;
        setArtist(a);
        setSongs(Array.isArray(s) ? s : []);
        setState('ok');
        document.title = `${a.stageName} · Zema`;
      })
      .catch(() => !cancelled && setState('missing'));
    api.get<Artist[]>('/api/artists').then((list) => !cancelled && setOthers(list)).catch(() => {});
    setTipInfo(null);
    api.get<TipInfo>(`/api/artists/${encodeURIComponent(id)}/tip-info`).then((t) => !cancelled && setTipInfo(t)).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Back from Chapa (?tip=<txRef>): the server checks with Chapa whether it was really paid.
  useEffect(() => {
    const txRef = new URLSearchParams(window.location.search).get('tip');
    if (!txRef) return;
    window.history.replaceState(null, '', window.location.pathname);
    api
      .post<{ status: string; amount: number; artistName: string }>(`/api/tips/verify/${encodeURIComponent(txRef)}`)
      .then((r) =>
        setNotice(
          r.status === 'success'
            ? tr('Thank you! Your {n} ETB tip for {name} was confirmed.', { n: r.amount, name: r.artistName })
            : r.status === 'failed'
              ? tr('Your tip could not be confirmed. If money left your account, please contact support.')
              : tr("Chapa hasn't confirmed your tip yet. If you paid, it will be counted within a few minutes.")
        )
      )
      .catch((e) => setNotice(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    if (!signedIn || !id) return setFollowing(null);
    api
      .get<string[]>('/api/user/follows')
      .then((ids) => setFollowing(ids.includes(id)))
      .catch(() => setFollowing(null));
  }, [signedIn, id]);

  const toggleFollow = async () => {
    if (!artist) return;
    if (!signedIn) return onNavigate('landing');
    setFollowBusy(true);
    try {
      const r = await api.post<{ following: boolean }>(`/api/artists/${artist.id}/follow`);
      setFollowing(r.following);
      setArtist({ ...artist, followers: Math.max(0, artist.followers + (r.following ? 1 : -1)) });
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    } finally {
      setFollowBusy(false);
    }
  };

  const top = useMemo(() => [...songs].sort((a, b) => (b.playCount || 0) - (a.playCount || 0)), [songs]);
  // Albums (one card each, a song of it identifies it) and singles, newest first.
  const albums = useMemo(() => {
    const m = new Map<string, Song[]>();
    for (const s of songs) if (isAlbum(s.albumTitle)) m.set(s.albumTitle!.toLowerCase(), [...(m.get(s.albumTitle!.toLowerCase()) || []), s]);
    return [...m.values()].sort((a, b) => (b[0].releaseDate || '').localeCompare(a[0].releaseDate || ''));
  }, [songs]);
  const singles = useMemo(() => songs.filter((s) => !isAlbum(s.albumTitle)).sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || '')), [songs]);
  const latest = albums[0] && (!singles[0] || (albums[0][0].releaseDate || '') >= (singles[0].releaseDate || '')) ? albums[0] : singles[0] ? [singles[0]] : null;
  const similar = useMemo(() => {
    if (!artist) return [];
    const rest = others.filter((a) => a.id !== artist.id);
    const same = rest.filter((a) => a.genre && a.genre === artist.genre);
    return [...same, ...rest.filter((a) => !same.includes(a)).sort((a, b) => (b.totalPlays || 0) - (a.totalPlays || 0))].slice(0, 12);
  }, [artist, others]);

  if (state === 'missing')
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-2xl font-bold text-white">{tr("This artist isn't available")}</p>
        <p className="text-[#bac9cd]">{tr('It may have been removed, or the link is wrong.')}</p>
        <button type="button" onClick={() => onNavigate('home')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
          {tr('Explore Zema')}
        </button>
      </div>
    );
  if (state === 'loading' || !artist) return <p className="text-[#859397] py-20 text-center">{tr('Loading…')}</p>;

  const playingHere = Boolean(currentSong && songs.some((s) => s.id === currentSong.id));
  const playAll = () => (playingHere ? togglePlay() : top.length && playSong(top[0], top));
  const playGroup = (list: Song[]) => (currentSong && list.some((s) => s.id === currentSong.id) ? togglePlay() : playSong(list[0], list));
  const groupPlaying = (list: Song[]) => Boolean(isPlaying && currentSong && list.some((s) => s.id === currentSong.id));
  const isMe = Boolean(signedIn && artist.userId && artist.userId === user?.id);
  const share = async () => {
    const r = await shareLink({ title: `${artist.stageName} on Zema`, url: artistPath(artist.id) });
    setNotice(r === 'copied' ? tr('Link copied — paste it in Telegram or WhatsApp') : r === 'failed' ? tr("Couldn't share. Copy the address from your browser.") : null);
    if (r === 'copied') setTimeout(() => setNotice(null), 3000);
  };
  const links = artist.socialLinks ? (Object.entries(artist.socialLinks).filter(([, v]) => v) as [string, string][]) : [];
  const href = (k: string, v: string) =>
    /^https?:\/\//i.test(v)
      ? v
      : k === 'instagram'
        ? `https://instagram.com/${v.replace(/^@/, '')}`
        : k === 'tiktok'
          ? `https://tiktok.com/@${v.replace(/^@/, '')}`
          : k === 'youtube'
            ? `https://youtube.com/${v.startsWith('@') ? v : `@${v}`}`
            : k === 'telegram'
              ? `https://t.me/${v.replace(/^@/, '')}`
              : `https://facebook.com/${v}`;
  const circle = 'w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white flex items-center justify-center transition cursor-pointer';

  return (
    <div className={`pb-16 ${bleed ? '-mx-4 md:-mx-8' : ''}`}>
      {tipOpen && tipInfo && <TipDialog artistId={artist.id} artistName={artist.stageName} info={tipInfo} onClose={() => setTipOpen(false)} />}

      {/* Hero: the photo, the name over it, and Play / Follow */}
      <header className="relative h-[460px] sm:h-[540px] lg:h-[600px] overflow-hidden rounded-t-2xl bg-[#1c1b1d]">
        {artist.imageUrl && <img src={artist.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_20%]" referrerPolicy="no-referrer" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#131315] via-[#131315]/45 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />

        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <button type="button" onClick={() => (window.history.length > 1 ? window.history.back() : onNavigate('home'))} aria-label={tr('Back')} className={circle}>
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            {tipInfo?.available && !isMe && (
              <button
                type="button"
                onClick={() => (signedIn ? setTipOpen(true) : onNavigate('landing'))}
                className="h-11 sm:h-12 px-4 rounded-full bg-[#FFD700] hover:bg-[#ffe234] text-black text-sm font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <HandCoins className="w-4 h-4" /> {tr('Send a tip')}
              </button>
            )}
            <button type="button" onClick={share} aria-label={tr('Share')} title={tr('Share')} className={circle}>
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 px-4 pb-6 sm:pb-8 flex flex-col items-center text-center">
          {artist.verified && (
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#00ddfa] mb-2 drop-shadow">
              <BadgeCheck className="w-4 h-4" /> {tr('Verified artist')}
            </p>
          )}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-none drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)] break-words max-w-full">{artist.stageName}</h1>
          <p className="mt-2 text-sm text-white/80">
            {artist.followers.toLocaleString()} {artist.followers === 1 ? tr('follower') : tr('followers')}
            {artist.genre ? ` · ${artist.genre}` : ''}
          </p>
          <div className="mt-5 flex items-center justify-center gap-4 sm:gap-5">
            <button type="button" onClick={() => about.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} aria-label={tr('About')} title={tr('About')} className={circle}>
              <Info className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={playAll}
              disabled={!songs.length}
              aria-label={tr(playingHere && isPlaying ? 'Pause' : 'Play')}
              className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#00ddfa] hover:bg-[#33e6ff] hover:scale-105 text-[#001f25] flex items-center justify-center shadow-xl shadow-[#00ddfa]/25 transition cursor-pointer disabled:opacity-40"
            >
              {playingHere && isPlaying ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-1" />}
            </button>
            {!isMe && (
              <button
                type="button"
                onClick={toggleFollow}
                disabled={followBusy}
                aria-pressed={Boolean(following)}
                className={`h-11 sm:h-12 px-5 rounded-full text-sm font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-50 ${
                  following ? 'bg-[#00ddfa]/15 text-[#00ddfa] border border-[#00ddfa]' : 'bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/30'
                }`}
              >
                {following ? <Check className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                {following ? tr('Following') : tr('Follow')}
              </button>
            )}
          </div>
          {notice && (
            <p role="status" className="mt-4 rounded-xl px-4 py-2 text-sm bg-[#00ddfa]/10 border border-[#00ddfa]/40 text-[#c8f6ff] max-w-xl">
              {notice}
            </p>
          )}
        </div>
      </header>

      <div className="px-4 md:px-8 pt-6 space-y-10">
        {songs.length === 0 && <p className="text-sm text-[#859397] py-6">{tr('No songs yet.')}</p>}

        {/* Top Songs: three rows that scroll sideways together */}
        {top.length > 0 && (
          <Shelf title={tr('Top Songs')} rows={3} onTitle={() => setAllSongs((v) => !v)}>
            {top.map((s) => {
              const here = currentSong?.id === s.id;
              return (
                <div
                  key={s.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => (here ? togglePlay() : playSong(s, top))}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), here ? togglePlay() : playSong(s, top))}
                  className="group snap-start flex items-center gap-3 py-2 pr-1 border-b border-white/10 cursor-pointer min-w-0"
                >
                  <span className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-md overflow-hidden shadow-md">
                    <img src={s.coverUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
                    <span className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${here && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                      {here && isPlaying ? <Pause className="w-5 h-5 fill-white text-white" /> : <Play className="w-5 h-5 fill-white text-white" />}
                    </span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={`block truncate font-medium ${here ? 'text-[#00ddfa]' : 'text-white'}`}>{s.title}</span>
                    <span className="flex items-center gap-1.5 min-w-0 text-sm text-[#859397]">
                      {s.explicit && <ExplicitBadge />}
                      <span className="truncate">
                        {isAlbum(s.albumTitle) ? s.albumTitle : tr('Single')}
                        {year(s) ? ` · ${year(s)}` : ''}
                      </span>
                    </span>
                  </span>
                  <span onClick={(e) => e.stopPropagation()}>
                    <SongMenu song={s} />
                  </span>
                </div>
              );
            })}
          </Shelf>
        )}
        {allSongs && (
          <section className="space-y-3">
            <div className="flex items-end justify-between">
              <h2 className="text-xl font-bold text-white">{tr('All songs')}</h2>
              <button type="button" onClick={() => setAllSongs(false)} className="text-sm font-bold text-[#bac9cd] hover:text-white cursor-pointer">
                {tr('Show less')}
              </button>
            </div>
            <SongRows songs={top} numbered />
          </section>
        )}

        {/* Latest release, big */}
        {latest && (
          <LatestRelease
            list={latest}
            onOpen={() => (isAlbum(latest[0].albumTitle) ? onNavigate(albumPath(latest[0].id)) : playGroup(latest))}
            onPlay={() => playGroup(latest)}
            playing={groupPlaying(latest)}
          />
        )}

        {albums.length > 0 && (
          <Shelf title={tr('Albums')}>
            {albums.map((list) => (
              <MediaCard
                key={list[0].id}
                width="w-44 sm:w-56"
                image={<img src={list[0].coverUrl} alt="" loading="lazy" className="w-full h-full object-cover" />}
                title={list[0].albumTitle!}
                subtitle={`${year(list[0])}${year(list[0]) ? ' · ' : ''}${tr(list.length === 1 ? '1 song' : '{n} songs', { n: list.length })}`}
                onOpen={() => onNavigate(albumPath(list[0].id))}
                onPlay={() => playGroup(list)}
                playing={groupPlaying(list)}
              />
            ))}
          </Shelf>
        )}

        {singles.length > 0 && (
          <Shelf title={tr('Singles & EPs')}>
            {singles.map((s) => (
              <MediaCard
                key={s.id}
                width="w-40 sm:w-48"
                image={<img src={s.coverUrl} alt="" loading="lazy" className="w-full h-full object-cover" />}
                title={s.title}
                subtitle={`${year(s)}${year(s) ? ' · ' : ''}${tr('Single')}`}
                onOpen={() => playGroup([s])}
                onPlay={() => playGroup([s])}
                playing={groupPlaying([s])}
              />
            ))}
          </Shelf>
        )}

        {similar.length > 0 && (
          <Shelf title={tr('Similar artists')}>
            {similar.map((a) => (
              <MediaCard
                key={a.id}
                round
                image={a.imageUrl ? <img src={a.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover" /> : <span className="block w-full h-full bg-[#2a2a2c]" />}
                title={a.stageName}
                subtitle={a.genre || tr('Artist')}
                onOpen={() => onNavigate(artistPath(a.id))}
              />
            ))}
          </Shelf>
        )}

        {/* About */}
        <section ref={about} className="scroll-mt-28 space-y-3">
          <h2 className="text-2xl font-extrabold text-white tracking-tight">{tr('About')}</h2>
          <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#0f3d45] via-[#1c1b1d] to-[#2a2410] border border-white/10 grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {artist.imageUrl && <img src={artist.imageUrl} alt="" loading="lazy" className="w-full h-56 md:h-full object-cover object-top" />}
            <div className="p-5 md:p-7 space-y-4 min-w-0">
              <div className="flex flex-wrap gap-6">
                <Stat n={artist.followers} label={artist.followers === 1 ? tr('follower') : tr('followers')} />
                <Stat n={artist.totalPlays || songs.reduce((a, s) => a + (s.playCount || 0), 0)} label={tr('plays')} />
                <Stat n={songs.length} label={songs.length === 1 ? tr('song') : tr('songs')} />
              </div>
              {artist.bio ? (
                <div>
                  <p className={`text-[#d4d0d3] whitespace-pre-wrap leading-relaxed ${bioOpen ? '' : 'line-clamp-4'}`}>{artist.bio}</p>
                  {artist.bio.length > 240 && (
                    <button type="button" onClick={() => setBioOpen((v) => !v)} className="mt-1 text-sm font-bold text-[#00ddfa] hover:underline cursor-pointer">
                      {bioOpen ? tr('Show less') : tr('More')}
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#859397]">{tr('{name} hasn’t added a bio yet.', { name: artist.stageName })}</p>
              )}
              {links.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {links.map(([k, v]) => (
                    <a key={k} href={href(k, v)} target="_blank" rel="noopener noreferrer nofollow" className="px-3 py-1.5 rounded-full bg-white/10 text-xs font-semibold text-[#e5e1e4] hover:bg-white/20 capitalize">
                      {k}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

const Stat: React.FC<{ n: number; label: string }> = ({ n, label }) => (
  <p>
    <span className="block text-2xl font-black text-white tabular-nums">{n.toLocaleString()}</span>
    <span className="text-xs uppercase tracking-wider text-[#859397]">{label}</span>
  </p>
);

/** The newest album or single, shown big with its cover. */
const LatestRelease: React.FC<{ list: Song[]; onOpen: () => void; onPlay: () => void; playing: boolean }> = ({ list, onOpen, onPlay, playing: on }) => {
  const song = list[0];
  const count = list.length;
  const isAlb = isAlbum(song.albumTitle);
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-extrabold text-white tracking-tight">{tr('Latest release')}</h2>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
        className="group flex items-center gap-4 sm:gap-6 p-3 sm:p-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 transition-colors cursor-pointer max-w-2xl"
      >
        <img src={song.coverUrl} alt="" loading="lazy" className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl object-cover shadow-xl shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">{song.releaseDate ? new Date(song.releaseDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</p>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-white truncate">{isAlb ? song.albumTitle : song.title}</p>
          <p className="text-sm text-[#859397]">{isAlb ? tr(count === 1 ? 'Album · 1 song' : 'Album · {n} songs', { n: count }) : tr('Single')}</p>
          <button
            type="button"
            onClick={(e) => (e.stopPropagation(), onPlay())}
            className="mt-3 h-10 px-5 rounded-full bg-[#00ddfa] hover:bg-[#33e6ff] text-[#001f25] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            {on ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            {tr(on ? 'Pause' : 'Play')}
          </button>
        </div>
      </div>
    </section>
  );
};
