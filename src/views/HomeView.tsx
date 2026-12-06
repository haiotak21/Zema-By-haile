import React, { useEffect, useState } from 'react';
import { Play, Pause, Sparkles, Flame, Mic2 } from 'lucide-react';
import { Song, Artist } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { collectionPath, goTo } from '../lib/useUrlTab';
import { COLLECTIONS } from '../lib/collections';
import { SongRows } from '../components/SongRows';
import { tr } from '../utils/tr';
import { PromoBanner } from '../components/PromoBanner';
import { NewsCard } from './content/NewsPages';
import { PodcastCard } from './content/PodcastPages';
import type { NewsItem, PodcastShow } from '../lib/content';


export const HomeView: React.FC<{ onNavigateToArtist?: (artistId: string) => void }> = ({
  onNavigateToArtist,
}) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const [recent, setRecent] = useState<Song[]>([]);
  const [forYou, setForYou] = useState<Song[]>([]);
  const [collections, setCollections] = useState<{ slug: string; count: number; coverUrl: string | null }[]>([]);
  const [showAll, setShowAll] = useState(false);

  const [songs, setSongs] = useState<Song[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [podcasts, setPodcasts] = useState<PodcastShow[]>([]);
  useEffect(() => {
    api.get<{ posts: NewsItem[] }>('/api/news?limit=3').then((r) => setNews(r.posts)).catch(() => {});
    api.get<PodcastShow[]>('/api/podcasts').then(setPodcasts).catch(() => {});
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    api.get<typeof collections>('/api/collections').then(setCollections).catch(() => {});
  }, []);
  useEffect(() => {
    setRecent([]);
    setForYou([]);
    if (!signedIn) return;
    api.get<Song[]>('/api/user/recent').then(setRecent).catch(() => {});
    api.get<{ songs: Song[] }>('/api/user/for-you').then((r) => setForYou(r.songs)).catch(() => {});
  }, [signedIn, user?.id]);

  const fetchData = async () => {
    try {
      const [songsRes, artistsRes] = await Promise.all([
        fetch('/api/songs'),
        fetch('/api/artists'),
      ]);
      const songsData = await songsRes.json();
      const artistsData = await artistsRes.json();

      if (songsData && songsData.length > 0) {
        setSongs(songsData);
      }
      if (artistsData && artistsData.length > 0) {
        setArtists(artistsData);
      }
    } catch {
      // Keep initial state
    } finally {
      setLoaded(true);
    }
  };

  // Everything here comes from the real catalog (featured / trending flags set by admins, else most played).
  const byPlays = [...songs].sort((x, y) => (y.playCount || 0) - (x.playCount || 0));
  const heroSong: Song | undefined = songs.find((x) => x.isFeatured) || byPlays[0];
  const flagged = songs.filter((x) => x.isTrending && x.id !== heroSong?.id);
  const trending = (flagged.length >= 3 ? flagged : byPlays.filter((x) => x.id !== heroSong?.id)).slice(0, 5);

  const isHeroPlaying = Boolean(heroSong && currentSong?.id === heroSong.id && isPlaying);

  return (
    <div className="space-y-10 pb-16">
      {loaded && songs.length === 0 && (
        <p className="text-center text-[#bac9cd] py-20 border border-dashed border-white/10 rounded-2xl">
          {tr('No songs have been published yet. Approved songs will appear here.')}
        </p>
      )}

      {/* Banners and ads from the admin's Promotions section */}
      <PromoBanner placement="home_top" />

      {/* Hero Carousel Section */}
      {heroSong && (
      <section className="relative h-[420px] rounded-2xl overflow-hidden group shadow-2xl border border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
          style={{
            backgroundImage: `url('${heroSong.coverUrl}')`,
          }}
        />
        {/* Hero Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-[#0b0b0b]/60 to-transparent" />

        <div className="absolute bottom-0 left-0 p-5 md:p-8 w-full md:w-2/3 z-10">
          <div className="flex items-center gap-2 mb-4 bg-black/40 backdrop-blur-md w-fit px-3 py-1 rounded-full border border-[#FFD700]/30">
            <Sparkles className="w-4 h-4 text-[#FFD700]" />
            <span className="text-[#FFD700] text-[10px] font-bold uppercase tracking-widest">
              {t('trendingEthiopia')}
            </span>
          </div>

          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-2 leading-tight tracking-tight">
            {heroSong.title}{' '}
            {heroSong.amharicTitle && !heroSong.title.includes(heroSong.amharicTitle) && (
              <span className="text-[#FFD700] font-normal font-serif">({heroSong.amharicTitle})</span>
            )}
          </h2>

          <p className="text-[#bac9cd] text-sm md:text-base mb-8 line-clamp-2 max-w-xl leading-relaxed">
            {heroSong.artistName} · {heroSong.genre}
            {heroSong.albumTitle && heroSong.albumTitle !== 'Single' ? ` · ${heroSong.albumTitle}` : ''}
          </p>

          <div className="flex items-center gap-4">
            <button
              onClick={() => (isHeroPlaying ? togglePlay() : playSong(heroSong, [heroSong, ...songs.filter((x) => x.id !== heroSong.id)]))}
              className="bg-[#FFD700] hover:bg-[#ffe234] text-black px-6 md:px-10 py-3 whitespace-nowrap rounded-full font-bold flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#FFD700]/20 cursor-pointer"
            >
              {isHeroPlaying ? (
                <Pause className="w-5 h-5 fill-black" />
              ) : (
                <Play className="w-5 h-5 fill-black ml-0.5" />
              )}
              <span>{t('playNow')}</span>
            </button>

            <button
              onClick={() => onNavigateToArtist && onNavigateToArtist(heroSong.artistId)}
              className="border border-white/20 backdrop-blur-md text-white px-5 md:px-8 py-3 whitespace-nowrap rounded-full font-bold hover:bg-white/10 transition-all cursor-pointer"
            >
              {t('viewProfile')}
            </button>
          </div>
        </div>
      </section>
      )}

      {recent.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xl font-bold text-white">{tr('Recently played')}</h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
            {recent.map((s) => (
              <button key={s.id} type="button" onClick={() => (currentSong?.id === s.id ? togglePlay() : playSong(s, recent))} className="w-32 shrink-0 text-left cursor-pointer">
                <img src={s.coverUrl} alt="" loading="lazy" className="w-32 h-32 rounded-xl object-cover" />
                <span className={`block mt-2 text-sm font-semibold truncate ${currentSong?.id === s.id ? 'text-[#00ddfa]' : 'text-white'}`}>{s.title}</span>
                <span className="block text-xs text-[#859397] truncate">{s.artistName}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Trending Section */}
      {trending.length > 0 && (
      <section className="space-y-6">
        <div className="flex justify-between items-end">
          <div className="flex items-center gap-3">
            <Flame className="w-6 h-6 text-[#FFD700]" />
            <h3 className="text-2xl font-bold text-white">{t('trendingEthiopia')}</h3>
          </div>
          <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="text-[#00daf6] text-sm font-bold hover:underline cursor-pointer">
            {showAll ? tr('Show less') : t('viewAll')}
          </button>
        </div>
        {showAll && <SongRows songs={byPlays.slice(0, 50)} numbered />}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6">
          {trending.map((cardSong) => {
            const isCurrent = currentSong?.id === cardSong.id;
            const isThisPlaying = isCurrent && isPlaying;

            return (
              <div
                key={cardSong.id}
                onClick={() =>
                  isCurrent ? togglePlay() : playSong(cardSong, trending)
                }
                className="bg-[#201f22]/60 backdrop-blur-xl border border-white/10 p-4 rounded-xl group cursor-pointer hover:bg-[#2a2a2c] hover:-translate-y-1 transition-all duration-300"
              >
                <div className="relative aspect-square rounded-lg overflow-hidden mb-4">
                  <img
                    src={cardSong.coverUrl}
                    alt={cardSong.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div
                    className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity duration-300 ${
                      isThisPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full bg-[#FFD700] text-black flex items-center justify-center shadow-lg shadow-[#FFD700]/30 transform group-hover:scale-105 transition-transform">
                      {isThisPlaying ? (
                        <Pause className="w-6 h-6 fill-black" />
                      ) : (
                        <Play className="w-6 h-6 fill-black ml-0.5" />
                      )}
                    </div>
                  </div>
                </div>
                <h4 className="font-bold truncate text-sm text-white">{cardSong.title}</h4>
                <p className="text-[#bac9cd] text-xs mt-1 truncate">{cardSong.artistName}</p>
              </div>
            );
          })}
        </div>
      </section>
      )}

      <PromoBanner placement="home_middle" />

      {podcasts.length > 0 && (
        <section className="space-y-3">
          <div className="flex justify-between items-end">
            <h3 className="text-xl font-bold text-white">{tr('Podcasts')}</h3>
            <button type="button" onClick={() => goTo('/podcasts')} className="text-[#00daf6] text-sm font-bold hover:underline cursor-pointer">{t('viewAll')}</button>
          </div>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
            {podcasts.slice(0, 10).map((p) => (
              <div key={p.id} className="w-36 shrink-0">
                <PodcastCard show={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {news.length > 0 && (
        <section className="space-y-3">
          <div className="flex justify-between items-end">
            <h3 className="text-xl font-bold text-white">{tr('Latest news')}</h3>
            <button type="button" onClick={() => goTo('/news')} className="text-[#00daf6] text-sm font-bold hover:underline cursor-pointer">{t('viewAll')}</button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {news.map((p) => (
              <NewsCard key={p.id} post={p} compact />
            ))}
          </div>
        </section>
      )}

      {forYou.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xl font-bold text-white">{tr('Made for you')}</h3>
          <SongRows songs={forYou.slice(0, 8)} />
        </section>
      )}

      {collections.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xl font-bold text-white">{tr('Ethiopian collections')}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {collections.map((c) => {
              const info = COLLECTIONS.find((x) => x.slug === c.slug)!;
              return (
                <button key={c.slug} type="button" onClick={() => goTo(collectionPath(c.slug))} className="relative h-24 rounded-2xl overflow-hidden text-left cursor-pointer border border-white/10 group">
                  {c.coverUrl && <img src={c.coverUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-70 transition-opacity" />}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/10" />
                  <span className="absolute bottom-3 left-3 right-3">
                    <span className="block font-bold text-white truncate">{language === 'am' ? info.amharic : info.name}</span>
                    <span className="block text-xs text-[#bac9cd]">{tr(c.count === 1 ? '1 song' : '{n} songs', { n: c.count })}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Artists */}
      {artists.length > 0 && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center gap-2">
            <Mic2 className="w-5 h-5 text-[#FFD700]" />
            <h3 className="text-xl font-bold text-white">{t('popularArtists')}</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {artists.map((artist) => (
              <div
                key={artist.id}
                onClick={() => onNavigateToArtist && onNavigateToArtist(artist.id)}
                className="group p-5 bg-[#201f22]/40 hover:bg-[#201f22] border border-white/5 rounded-2xl text-center space-y-3 transition-all cursor-pointer"
              >
                <img
                  src={artist.imageUrl}
                  alt={artist.name}
                  className="w-20 h-20 rounded-full mx-auto object-cover border-2 border-white/10 group-hover:border-[#FFD700] transition-colors shadow-lg"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h4 className="text-sm font-bold text-white truncate">{artist.stageName}</h4>
                  <p className="text-xs text-[#FFD700] font-medium">{artist.genre}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
