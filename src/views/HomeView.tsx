// Home: the big banner at the top (the song an admin pinned, rotating with the admin's banners and ads),
// a greeting and filters (All · Music · Podcasts · News), quick tiles for what the person plays most,
// their Zema Mixes, then rows to scroll: Jump back in, Trending, New releases, Podcasts, collections,
// artists and news.
import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, Sparkles, Mic2, ShieldCheck } from 'lucide-react';
import type { Song, Artist } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { albumPath, artistPath, collectionPath, goTo, isAlbum, playlistPath, podcastPath } from '../lib/useUrlTab';
import { COLLECTIONS } from '../lib/collections';
import { tr } from '../utils/tr';
import { PromoBanner } from '../components/PromoBanner';
import { NewsCard } from './content/NewsPages';
import { PodcastCard } from './content/PodcastPages';
import { episodeToSong, type NewsItem, type PodcastShow, type PodcastEpisode } from '../lib/content';
import { Shelf, MediaCard, QuickTile } from '../components/home/Shelf';
import { MosaicCover } from '../components/TrackListPage';
import { LikedCover } from './LikedSongsPage';

type Filter = 'all' | 'music' | 'podcasts' | 'news';
interface PlaylistTile {
  id: string;
  title: string;
  songIds: string[];
  coverUrl?: string;
  hasCustomCover?: boolean;
  covers?: string[];
}
interface Mix {
  id: string;
  songs: Song[];
  cover: string;
  artists: string[];
}

const albumKey = (s: Song) => (isAlbum(s.albumTitle) ? `a:${s.artistId}:${s.albumTitle}` : `s:${s.id}`);
const Img: React.FC<{ src?: string; className?: string }> = ({ src, className = 'w-full h-full object-cover' }) =>
  src ? <img src={src} alt="" loading="lazy" className={className} referrerPolicy="no-referrer" /> : <span className={`block bg-[#2a2a2c] ${className}`} />;

/** Up to six personal mixes, each started from one artist the person plays, filled with similar songs. */
function buildMixes(source: Song[], catalog: Song[], artists: Artist[]): Mix[] {
  const seeds: string[] = [];
  for (const s of source) if (!seeds.includes(s.artistId)) seeds.push(s.artistId);
  const pool = [...source, ...catalog.filter((c) => !source.some((s) => s.id === c.id))];
  const mixes: Mix[] = [];
  for (const artistId of seeds.slice(0, 6)) {
    const own = catalog.filter((s) => s.artistId === artistId);
    const genres = new Set(own.map((s) => s.genre));
    const similar = pool.filter((s) => s.artistId !== artistId && genres.has(s.genre));
    const rest = pool.filter((s) => s.artistId !== artistId && !genres.has(s.genre));
    const songs: Song[] = [];
    // Mixed in turns: the seed artist, then similar songs, so it isn't one artist for ten songs.
    for (let i = 0; songs.length < 30 && (i < own.length || i < similar.length); i++) {
      if (own[i]) songs.push(own[i]);
      if (similar[i]) songs.push(similar[i]);
    }
    for (const s of rest) if (songs.length < 12) songs.push(s);
    const unique = songs.filter((s, i) => songs.findIndex((x) => x.id === s.id) === i);
    if (unique.length < 3) continue;
    const names = Array.from(new Set(unique.map((s) => s.artistName)));
    const artist = artists.find((a) => a.id === artistId);
    mixes.push({ id: artistId, songs: unique, cover: artist?.imageUrl || unique[0].coverUrl, artists: names });
  }
  return mixes;
}

export const HomeView: React.FC<{ onNavigateToArtist?: (artistId: string) => void }> = ({ onNavigateToArtist }) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');

  const [filter, setFilter] = useState<Filter>('all');
  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [recent, setRecent] = useState<Song[]>([]);
  const [forYou, setForYou] = useState<Song[]>([]);
  const [liked, setLiked] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistTile[]>([]);
  const [following, setFollowing] = useState<Artist[]>([]);
  const [collections, setCollections] = useState<{ slug: string; count: number; coverUrl: string | null }[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [podcasts, setPodcasts] = useState<PodcastShow[]>([]);
  // Artists see their own released songs; staff get a way back to the admin panel. Same Home for everyone.
  const isArtist = user?.role === 'artist';
  const isStaffUser = user?.role === 'admin' || user?.role === 'superadmin';
  const [mine, setMine] = useState<{ stageName: string; songs: { id: string; title: string; coverUrl: string; plays: number; status: string }[] } | null>(null);
  useEffect(() => {
    setMine(null);
    if (!isArtist) return;
    api
      .get<{ artist: { stageName: string } | null; songs: { id: string; title: string; coverUrl: string; plays: number; status: string }[] }>('/api/artist/catalog')
      .then((r) => r.artist && setMine({ stageName: r.artist.stageName, songs: r.songs }))
      .catch(() => {});
  }, [isArtist, user?.id]);

  useEffect(() => {
    Promise.all([api.get<Song[]>('/api/songs').catch(() => []), api.get<Artist[]>('/api/artists').catch(() => [])])
      .then(([s, a]) => (setSongs(s), setArtists(a)))
      .finally(() => setLoaded(true));
    api.get<typeof collections>('/api/collections').then(setCollections).catch(() => {});
    api.get<{ posts: NewsItem[] }>('/api/news?limit=9').then((r) => setNews(r.posts)).catch(() => {});
    api.get<PodcastShow[]>('/api/podcasts').then(setPodcasts).catch(() => {});
  }, []);
  useEffect(() => {
    setRecent([]);
    setForYou([]);
    setLiked([]);
    setPlaylists([]);
    setFollowing([]);
    if (!signedIn) return;
    api.get<Song[]>('/api/user/recent').then(setRecent).catch(() => {});
    api.get<{ songs: Song[] }>('/api/user/for-you').then((r) => setForYou(r.songs)).catch(() => {});
    api.get<{ song: Song }[]>('/api/user/likes').then((r) => setLiked(r.map((x) => x.song))).catch(() => {});
    api.get<PlaylistTile[]>('/api/playlists').then(setPlaylists).catch(() => {});
    api.get<Artist[]>('/api/user/following').then(setFollowing).catch(() => {});
  }, [signedIn, user?.id]);

  // ---- Playing whole lists ----
  const isPlayingList = (ids: string[]) => Boolean(currentSong && isPlaying && ids.includes(currentSong.id));
  const playList = (list: Song[]) => {
    if (!list.length) return;
    if (currentSong && list.some((s) => s.id === currentSong.id)) return togglePlay();
    playSong(list[0], list);
  };
  const byArtist = (id: string) => songs.filter((s) => s.artistId === id).sort((a, b) => (b.playCount || 0) - (a.playCount || 0));
  const albumSongs = (s: Song) => (isAlbum(s.albumTitle) ? songs.filter((x) => x.artistId === s.artistId && x.albumTitle === s.albumTitle) : [s]);
  const playPlaylist = async (p: PlaylistTile) => {
    if (currentSong && p.songIds.includes(currentSong.id)) return togglePlay();
    const full = await api.get<{ songs: Song[] }>(`/api/playlists/${p.id}`).catch(() => null);
    if (full?.songs.length) playSong(full.songs[0], full.songs);
  };
  const playShow = async (show: PodcastShow) => {
    const d = await api.get<{ episodes: PodcastEpisode[] }>(`/api/podcasts/${show.id}`).catch(() => null);
    const live = d?.episodes.filter((e) => new Date(e.publishAt).getTime() <= Date.now()) || [];
    if (!live.length) return goTo(podcastPath(show.id));
    const queue = [...live].reverse().map((e) => episodeToSong(e, show));
    const latest = episodeToSong(live[0], show);
    if (currentSong?.id === latest.id) return togglePlay();
    playSong(latest, queue);
  };
  const openArtist = (id: string) => (onNavigateToArtist ? onNavigateToArtist(id) : goTo(artistPath(id)));

  // ---- What goes where ----
  const byPlays = useMemo(() => [...songs].sort((x, y) => (y.playCount || 0) - (x.playCount || 0)), [songs]);
  const featured = songs.find((x) => x.isFeatured) || byPlays[0];
  const flagged = songs.filter((x) => x.isTrending);
  const trending = (flagged.length >= 3 ? flagged : byPlays).slice(0, 12);
  const newReleases = useMemo(() => [...songs].sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || '')).slice(0, 12), [songs]);
  const mixes = useMemo(() => buildMixes(forYou.length ? forYou : byPlays, songs, artists), [forYou, byPlays, songs, artists]);

  // Jump back in: recently played, one card per album (or single).
  const jumpBack = useMemo(() => {
    const seen = new Set<string>();
    return recent.filter((s) => !seen.has(albumKey(s)) && seen.add(albumKey(s))).slice(0, 12);
  }, [recent]);

  // Quick tiles: Liked Songs, playlists, then the artists played lately and followed (up to 8).
  const quick = useMemo(() => {
    const tiles: { key: string; title: string; image: React.ReactNode; open: () => void; play?: () => void; ids: string[] }[] = [];
    const iconTile = (Icon: typeof Mic2, from: string) => (
      <span className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${from} to-[#131315]`}>
        <Icon className="w-1/2 h-1/2 text-white" />
      </span>
    );
    if (isArtist) tiles.push({ key: 'studio', title: tr('Artist Studio'), image: iconTile(Mic2, 'from-[#FFD700]'), open: () => goTo('/studio'), ids: [] });
    if (isStaffUser) tiles.push({ key: 'admin', title: tr('Admin panel'), image: iconTile(ShieldCheck, 'from-[#00ddfa]'), open: () => goTo('/admin'), ids: [] });
    if (liked.length) tiles.push({ key: 'liked', title: tr('Liked Songs'), image: <LikedCover iconClass="w-1/2 h-1/2" />, open: () => goTo('/liked'), play: () => playList(liked), ids: liked.map((s) => s.id) });
    for (const p of playlists.slice(0, 3))
      tiles.push({
        key: p.id,
        title: p.title,
        image: <MosaicCover covers={p.covers || []} custom={p.hasCustomCover ? p.coverUrl : null} className="w-full h-full" />,
        open: () => goTo(playlistPath(p.id)),
        play: p.songIds.length ? () => void playPlaylist(p) : undefined,
        ids: p.songIds,
      });
    const artistIds = Array.from(new Set([...recent.map((s) => s.artistId), ...following.map((a) => a.id)]));
    for (const id of artistIds) {
      if (tiles.length >= 8) break;
      const a = artists.find((x) => x.id === id) || following.find((x) => x.id === id);
      const list = byArtist(id);
      if (!a || !list.length) continue;
      tiles.push({ key: `artist-${id}`, title: a.stageName, image: <Img src={a.imageUrl} />, open: () => openArtist(id), play: () => playList(list), ids: list.map((s) => s.id) });
    }
    for (const s of jumpBack) {
      if (tiles.length >= 8) break;
      if (!isAlbum(s.albumTitle)) continue;
      const list = albumSongs(s);
      tiles.push({ key: `album-${albumKey(s)}`, title: s.albumTitle!, image: <Img src={s.coverUrl} />, open: () => goTo(albumPath(s.id)), play: () => playList(list), ids: list.map((x) => x.id) });
    }
    return tiles;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liked, playlists, recent, following, artists, songs, jumpBack, isArtist, isStaffUser]);

  const hour = new Date().getHours();
  const greeting = tr(hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
  const firstName = user?.name?.split(' ')[0];
  const chips: [Filter, string][] = [
    ['all', tr('All')],
    ['music', tr('Music')],
    ...(podcasts.length ? [['podcasts', tr('Podcasts')] as [Filter, string]] : []),
    ...(news.length ? [['news', tr('News')] as [Filter, string]] : []),
  ];
  const showMusic = filter === 'all' || filter === 'music';
  const collectionName = (slug: string) => {
    const info = COLLECTIONS.find((x) => x.slug === slug);
    return info ? (language === 'am' ? info.amharic : info.name) : slug;
  };

  return (
    <div className="pb-16 -mx-4 md:-mx-8">
      {/* Top: greeting, filters and quick tiles on a soft Zema-coloured glow */}
      <div className="px-4 md:px-8 pt-2 pb-8 bg-gradient-to-b from-[#0f3d45]/90 via-[#13262a]/60 to-transparent rounded-t-2xl">
        {/* The top banner: the pinned (featured) song, plus any banners and ads the admin added */}
        {(filter === 'all' || filter === 'music') && (
          <PromoBanner
            placement="home_top"
            fill
            className="h-[340px] md:h-[420px] mb-7"
            lead={
              featured ? (
                <HeroSong
                  song={featured}
                  playing={currentSong?.id === featured.id && isPlaying}
                  onPlay={() => (currentSong?.id === featured.id ? togglePlay() : playSong(featured, [featured, ...byPlays.filter((x) => x.id !== featured.id)]))}
                  onArtist={() => openArtist(featured.artistId)}
                  label={featured.isFeatured ? tr('Featured on Zema') : t('trendingEthiopia')}
                  playLabel={t('playNow')}
                  artistLabel={t('viewProfile')}
                />
              ) : undefined
            }
          />
        )}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            {greeting}
            {signedIn && firstName ? `, ${firstName}` : ''}
          </h1>
        </div>
        <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar" role="tablist" aria-label={tr('Show')}>
          {chips.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filter === id}
              onClick={() => setFilter(id)}
              className={`px-4 h-9 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                filter === id ? 'bg-[#00ddfa] text-[#001f25]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {showMusic && quick.length >= 1 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mt-5">
            {quick.map((q) => (
              <QuickTile key={q.key} title={q.title} image={q.image} onOpen={q.open} onPlay={q.play} playing={isPlayingList(q.ids)} />
            ))}
          </div>
        )}
      </div>

      <div className="px-4 md:px-8 space-y-10">
        {loaded && songs.length === 0 && filter !== 'podcasts' && filter !== 'news' && (
          <p className="text-center text-[#bac9cd] py-20 border border-dashed border-white/10 rounded-2xl">{tr('No songs have been published yet. Approved songs will appear here.')}</p>
        )}

        {/* Made for you: personal Zema Mixes */}
        {showMusic && mixes.length > 0 && (
          <Shelf eyebrow={signedIn ? tr('Made for') : undefined} title={signedIn ? user!.name : tr('Mixes to start with')}>
            {mixes.map((m, i) => (
              <MediaCard
                key={m.id}
                image={<MixCover cover={m.cover} n={i + 1} />}
                title={tr('Zema Mix {n}', { n: String(i + 1).padStart(2, '0') })}
                subtitle={tr('{names} and more', { names: m.artists.slice(0, 3).join(', ') })}
                onOpen={() => playList(m.songs)}
                onPlay={() => playList(m.songs)}
                playing={isPlayingList(m.songs.map((s) => s.id))}
              />
            ))}
          </Shelf>
        )}

        {showMusic && jumpBack.length > 0 && (
          <Shelf title={tr('Jump back in')} onShowAll={() => goTo('/library')}>
            {jumpBack.map((s) => {
              const list = albumSongs(s);
              return (
                <MediaCard
                  key={albumKey(s)}
                  image={<Img src={s.coverUrl} />}
                  title={isAlbum(s.albumTitle) ? s.albumTitle! : s.title}
                  subtitle={isAlbum(s.albumTitle) ? s.artistName : `${tr('Song')} · ${s.artistName}`}
                  onOpen={() => (isAlbum(s.albumTitle) ? goTo(albumPath(s.id)) : playList(list))}
                  onPlay={() => playList(list)}
                  playing={isPlayingList(list.map((x) => x.id))}
                />
              );
            })}
          </Shelf>
        )}

        {showMusic && mine && (
          <Shelf eyebrow={mine.stageName} title={tr('Your music on Zema')} onShowAll={() => goTo('/studio')}>
            {mine.songs.filter((x) => x.status === 'approved').length === 0 ? (
              <button type="button" onClick={() => goTo('/studio')} className="mx-3 my-2 px-6 py-8 rounded-xl border border-dashed border-white/15 text-left hover:border-[#FFD700]/60 cursor-pointer">
                <span className="block font-bold text-white">{tr('Nothing live yet')}</span>
                <span className="block text-sm text-[#859397]">{tr('Upload a song in Artist Studio. It shows here once it is approved.')}</span>
              </button>
            ) : (
              mine.songs
                .filter((x) => x.status === 'approved')
                .map((x) => {
                  const song = songs.find((s) => s.id === x.id);
                  return (
                    <MediaCard
                      key={x.id}
                      image={<Img src={x.coverUrl} />}
                      title={x.title}
                      subtitle={tr(x.plays === 1 ? '1 play' : '{n} plays', { n: x.plays.toLocaleString() })}
                      onOpen={() => (song ? playList([song]) : goTo('/studio'))}
                      onPlay={song ? () => playList([song]) : undefined}
                      playing={currentSong?.id === x.id && isPlaying}
                    />
                  );
                })
            )}
          </Shelf>
        )}

        {showMusic && <PromoBanner placement="home_middle" />}

        {showMusic && trending.length > 0 && (
          <Shelf title={t('trendingEthiopia')} onShowAll={() => goTo('/search')}>
            {trending.map((s) => (
              <MediaCard
                key={s.id}
                image={<Img src={s.coverUrl} />}
                title={s.title}
                subtitle={s.artistName}
                onOpen={() => (currentSong?.id === s.id ? togglePlay() : playSong(s, trending))}
                onPlay={() => (currentSong?.id === s.id ? togglePlay() : playSong(s, trending))}
                playing={currentSong?.id === s.id && isPlaying}
              />
            ))}
          </Shelf>
        )}

        {(filter === 'all' || filter === 'podcasts') && podcasts.length > 0 &&
          (filter === 'podcasts' ? (
            <section className="space-y-4">
              <h2 className="text-2xl font-extrabold text-white">{tr('Podcasts')}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {podcasts.map((p) => (
                  <PodcastCard key={p.id} show={p} />
                ))}
              </div>
            </section>
          ) : (
            <Shelf title={tr('Podcasts')} onShowAll={() => goTo('/podcasts')}>
              {podcasts.map((p) => (
                <MediaCard
                  key={p.id}
                  image={<Img src={p.coverUrl} />}
                  title={p.title}
                  subtitle={p.host}
                  onOpen={() => goTo(podcastPath(p.id))}
                  onPlay={() => void playShow(p)}
                  playing={Boolean(currentSong?.kind === 'episode' && currentSong.artistId === p.id && isPlaying)}
                />
              ))}
            </Shelf>
          ))}

        {showMusic && newReleases.length > 0 && (
          <Shelf title={tr('New releases')}>
            {newReleases.map((s) => (
              <MediaCard
                key={s.id}
                image={<Img src={s.coverUrl} />}
                title={s.title}
                subtitle={`${s.artistName}${s.releaseDate ? ` · ${s.releaseDate.slice(0, 4)}` : ''}`}
                onOpen={() => (currentSong?.id === s.id ? togglePlay() : playSong(s, newReleases))}
                onPlay={() => (currentSong?.id === s.id ? togglePlay() : playSong(s, newReleases))}
                playing={currentSong?.id === s.id && isPlaying}
              />
            ))}
          </Shelf>
        )}

        {showMusic && collections.length > 0 && (
          <Shelf title={tr('Ethiopian collections')}>
            {collections.map((c) => (
              <MediaCard
                key={c.slug}
                image={
                  <span className="relative block w-full h-full bg-gradient-to-br from-[#0f3d45] to-[#3d3315]">
                    {c.coverUrl && <img src={c.coverUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-60" />}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                    <span className="absolute left-3 right-3 bottom-3 text-lg font-black text-white leading-tight">{collectionName(c.slug)}</span>
                  </span>
                }
                title={collectionName(c.slug)}
                subtitle={tr(c.count === 1 ? '1 song' : '{n} songs', { n: c.count })}
                onOpen={() => goTo(collectionPath(c.slug))}
              />
            ))}
          </Shelf>
        )}

        {showMusic && artists.length > 0 && (
          <Shelf title={t('popularArtists')}>
            {[...artists]
              .sort((a, b) => (b.totalPlays || 0) - (a.totalPlays || 0))
              .map((a) => {
                const list = byArtist(a.id);
                return (
                  <MediaCard
                    key={a.id}
                    round
                    image={<Img src={a.imageUrl} />}
                    title={a.stageName}
                    subtitle={tr('Artist')}
                    onOpen={() => openArtist(a.id)}
                    onPlay={list.length ? () => playList(list) : undefined}
                    playing={isPlayingList(list.map((s) => s.id))}
                  />
                );
              })}
          </Shelf>
        )}

        {(filter === 'all' || filter === 'news') && news.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-end justify-between">
              <h2 className="text-2xl font-extrabold text-white tracking-tight">{tr('Latest news')}</h2>
              <button type="button" onClick={() => goTo('/news')} className="text-sm font-bold text-[#bac9cd] hover:text-white hover:underline cursor-pointer">
                {tr('Show all')}
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {news.slice(0, filter === 'news' ? 9 : 3).map((p) => (
                <NewsCard key={p.id} post={p} compact={filter !== 'news'} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

/** A mix's cover: the artist's photo with "Zema Mix" and its number in Zema colours. */
const MixCover: React.FC<{ cover: string; n: number }> = ({ cover, n }) => (
  <span className="relative block w-full h-full">
    <img src={cover} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" referrerPolicy="no-referrer" />
    <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
    <span className="absolute left-2 bottom-2 px-1.5 py-0.5 rounded bg-[#00ddfa] text-[#001f25] text-[13px] font-black tracking-tight">Zema Mix</span>
    <span className="absolute right-2 bottom-2 px-1.5 rounded bg-[#FFD700] text-black text-xl font-black leading-tight">{String(n).padStart(2, '0')}</span>
    <span className="absolute top-2 left-2 w-5 h-5 rounded-full bg-[#00ddfa] flex items-center justify-center text-[#001f25] text-[10px] font-black">Z</span>
  </span>
);

/** The big top banner for the pinned song: its cover fills the banner, with title, artist and Play. */
const HeroSong: React.FC<{ song: Song; playing: boolean; onPlay: () => void; onArtist: () => void; label: string; playLabel: string; artistLabel: string }> = ({
  song,
  playing,
  onPlay,
  onArtist,
  label,
  playLabel,
  artistLabel,
}) => (
  <div className="relative h-full overflow-hidden group">
    <div className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105" style={{ backgroundImage: `url('${song.coverUrl}')` }} />
    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-[#0b0b0b]/60 to-transparent" />
    <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0b]/70 via-transparent to-transparent" />
    <div className="absolute bottom-0 left-0 p-5 md:p-8 w-full md:w-2/3">
      <div className="flex items-center gap-2 mb-4 bg-black/40 backdrop-blur-md w-fit px-3 py-1 rounded-full border border-[#FFD700]/30">
        <Sparkles className="w-4 h-4 text-[#FFD700]" />
        <span className="text-[#FFD700] text-[10px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-2 leading-tight tracking-tight line-clamp-2">
        {song.title}{' '}
        {song.amharicTitle && !song.title.includes(song.amharicTitle) && <span className="text-[#FFD700] font-normal font-serif">({song.amharicTitle})</span>}
      </h2>
      <p className="text-[#bac9cd] text-sm md:text-base mb-6 md:mb-8 line-clamp-2 max-w-xl leading-relaxed">
        {song.artistName} · {song.genre}
        {isAlbum(song.albumTitle) ? ` · ${song.albumTitle}` : ''}
      </p>
      <div className="flex items-center gap-3 md:gap-4">
        <button
          type="button"
          onClick={onPlay}
          className="bg-[#FFD700] hover:bg-[#ffe234] text-black px-6 md:px-10 py-3 whitespace-nowrap rounded-full font-bold flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#FFD700]/20 cursor-pointer"
        >
          {playing ? <Pause className="w-5 h-5 fill-black" /> : <Play className="w-5 h-5 fill-black ml-0.5" />}
          <span>{playing ? tr('Pause') : playLabel}</span>
        </button>
        <button type="button" onClick={onArtist} className="border border-white/20 backdrop-blur-md text-white px-5 md:px-8 py-3 whitespace-nowrap rounded-full font-bold hover:bg-white/10 transition-all cursor-pointer">
          {artistLabel}
        </button>
      </div>
    </div>
  </div>
);
