import React, { useState, useEffect } from 'react';
import { Play, Heart, MoreHorizontal, X } from 'lucide-react';
import { Song, Artist } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { formatTime } from '../utils/lrcParser';

interface SearchViewProps {
  query: string;
  setQuery: (q: string) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({ query, setQuery }) => {
  const { playSong, currentSong, isPlaying } = usePlayer();
  const { t } = useLanguage();

  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [likedSongIds, setLikedSongIds] = useState<Set<string>>(new Set(['song-1', 'song-2']));
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Mulatu Astatke',
    'Jazz Vibes',
    'Teddy Afro',
    'Aster Aweke',
    'Tizita',
  ]);

  useEffect(() => {
    fetchData();
  }, [query, activeCategory]);

  const fetchData = async () => {
    try {
      let url = `/api/songs?search=${encodeURIComponent(query)}`;
      if (activeCategory !== 'all') {
        url += `&genre=${encodeURIComponent(activeCategory)}`;
      }
      const res = await fetch(url);
      const songData = await res.json();
      setSongs(songData || []);

      const artistRes = await fetch('/api/artists');
      const artistData = await artistRes.json();
      setArtists(artistData || []);
    } catch {
      // fallback
    }
  };

  const toggleLike = (e: React.MouseEvent, songId: string) => {
    e.stopPropagation();
    setLikedSongIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  };

  const removeRecentSearch = (e: React.MouseEvent, tag: string) => {
    e.stopPropagation();
    setRecentSearches((prev) => prev.filter((item) => item !== tag));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
  };

  // Filtered Artists based on search query
  const filteredArtists = query.trim()
    ? artists.filter(
        (a) =>
          a.name.toLowerCase().includes(query.toLowerCase()) ||
          a.stageName.toLowerCase().includes(query.toLowerCase())
      )
    : artists;

  // Category Bento Data from design template
  const categories = [
    {
      id: 'traditional',
      genre: 'Traditional',
      tag: 'Indigenous',
      title: 'Traditional',
      amharic: 'ባህላዊ',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD__N4h7fSadMyP9FkkyaQ9NhX-6g3VVTv-_QVgcvMPuqzoSnE9Ukls1_7ngR31ukjuZmLgH3ZKMiXcGuL8tvGdkzGN8xamvMCUuI-pcGJdmm1KP3kSyxdcg5Wbe7Bn60h_iZ4Ei_ak0zZ1Hl2Z2bHMUpRBabeUTZdVVth6Qv8bVJQl_YGU8dUQMrHA9FhYVxt8wRaKKGvG_NU8QqSDz2CgFoiJK06tFg13peSbIjp0qLk08jSMt9x3f93cwnAXVhvJT13Si9rOi90',
    },
    {
      id: 'ethio-jazz',
      genre: 'Ethio-Jazz',
      tag: 'Classic',
      title: 'Ethio-Jazz',
      amharic: 'ኢትዮ-ጃዝ',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDzzaqetnt0HTSdBf0tSxeKqbKkRxZsBQkgtGXWp9JOJ3VJEMcF3jfTtLOmWeKFVRgw7oMRFbR8j_qCGyKaFYmb4rrUoKWA8Qt-EIFUNxw44oFIfHa6rfClHV9jEQwW_UNrh6FjU0kE3CDDmJrSbiY_lzKA_i-6MGfKo0xTULhqcpvIjSDOwMKehKmcOK2bsRFCgiW518xCXVKw7zcdkL-X8GqNVEusP_Acv3W3n1WQ_xHh5anI9DrfkfQS3n2oz8UBg2LWb_ZG5uY',
    },
    {
      id: 'gospel',
      genre: 'Gospel',
      tag: 'Spiritual',
      title: 'Gospel',
      amharic: 'መዝሙር',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDIB6c9tZJsQYukybMKvwxpn_zF9Djf9MWcvxTwNQ8evzl51qYDUrZ1Xqy0Fyhf8EdwZCAmeG42El3_8w6N5g4a3hkVAiymwNaM7mjlU1E8s3v9ZlQAEY3rLF-GnD4cMnVmWMkGO4XggilElWbcPC4D4SMQwwZapVIObnMraC3WBovOovFliS9yz-O4dNinyGtXCRHbuVeVA-IpASAjmrB50Rz2TXWBg9QCir9M1Ce3kDXhVaWMZXaRbuPb_JXiTEvyjOmWiVDa2uE',
    },
    {
      id: 'pop',
      genre: 'Ethio-Pop',
      tag: 'Trending',
      title: 'Pop',
      amharic: 'ፖፕ',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCPV7fF1-sOQlTsLpSz7zTeGKwZhQMRKxlwySCm3epr3_rAnqrCUlqLP9vDASxUni-rL9JpLp_tfPWdiRLrD05QsP_Wciyv5QqqHmqtbi1ORnTaqRvrBE37gJIhj3oFT2yNIpdPC04K0emd7Xh2mM0n-lBTTpKJ4JPaK1ZZlk9J3l0nLbuM3Bc2kvKLlGsvudAQXHQpC1UCaKfyL2c7EZ8eC39r3wnbEhKAVieQDmc-IbbsSx2UTr1Ov3Z7BLRJuaHHuGcia1yZ7uo',
    },
  ];

  // Featured Playlists
  const featuredPlaylists = [
    {
      id: 'pl-1',
      title: 'Addis Vibes',
      subtitle: '50 Songs • 3.2M Saves',
      coverUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAq5Ja0sapn_h5k24y-dE9MFPv2H33zSOT30kMhMyckrUw06-sL3aXzDSgp7o6wVLCzJ-QkbFjHiL94GJGsvteLdGiYiCkk6kERFBAg_hY6mW-zN2cs7Wn4P5WzZ565IA-imzlvBGOtS_pzHG38MB3B5sOCKNQjRyPrTGRDhC9LB03Kw98j3CTA9zjcIAWqx7irAYV2yN3sT9EdyOFO12_DJmYDUNoflv07p2pKJOHcO0qj8iqMFS_xoPyA8xmZZ-iwt5WtZqMpUns',
    },
    {
      id: 'pl-2',
      title: 'Ethio-Jazz Gold',
      subtitle: '42 Songs • 1.8M Saves',
      coverUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDzzaqetnt0HTSdBf0tSxeKqbKkRxZsBQkgtGXWp9JOJ3VJEMcF3jfTtLOmWeKFVRgw7oMRFbR8j_qCGyKaFYmb4rrUoKWA8Qt-EIFUNxw44oFIfHa6rfClHV9jEQwW_UNrh6FjU0kE3CDDmJrSbiY_lzKA_i-6MGfKo0xTULhqcpvIjSDOwMKehKmcOK2bsRFCgiW518xCXVKw7zcdkL-X8GqNVEusP_Acv3W3n1WQ_xHh5anI9DrfkfQS3n2oz8UBg2LWb_ZG5uY',
    },
    {
      id: 'pl-3',
      title: 'Tizita Classics',
      subtitle: '35 Songs • 2.4M Saves',
      coverUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBJ-IRvwZjk9LuuXbC8eZewO828weKWO2SXp-MgCaZbEnI7QyAqRYTCo4ZqgaRjdhjjGZx-TyZqIgJJqAEc8jccGsdt-IM-R8lnvde8U95UnWMMoUBaVG44q5byBjQvtp09CdYG2e1pUGwePljjIjb0X5FH_q5W7LOnw-kPuefJIFyqoG6DMMkTyJmTSwsWSjvAOO-LBX8wLCUDnotIoFU6M8uRJNlkWz3Fy7iC-XRggUr4qPRcmnRAHrVNgFi0iZHDCJuTS7ZywU0',
    },
  ];

  return (
    <div className="space-y-12 pb-28">
      {/* Browse Categories Bento Grid */}
      <section className="mb-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-[#e5e1e4] flex items-center gap-3">
            <span>{t('search')}</span>
          </h2>
          <button
            onClick={() => {
              setActiveCategory('all');
              setQuery('');
            }}
            className="text-[#bac9cd] hover:text-[#00ddfa] transition-colors text-sm font-bold cursor-pointer"
          >
            {t('viewAll')}
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {categories.map((cat) => {
            const isActive =
              activeCategory === cat.genre || query.toLowerCase() === cat.genre.toLowerCase();
            return (
              <div
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.genre);
                  setQuery(cat.genre);
                }}
                className={`group relative aspect-square overflow-hidden rounded-2xl bg-[#1c1b1d]/70 backdrop-blur-2xl border border-white/10 hover:ring-1 ring-[#00ddfa]/30 transition-all duration-500 cursor-pointer ${
                  isActive ? 'ring-2 ring-[#00ddfa]' : ''
                }`}
              >
                <img
                  src={cat.img}
                  alt={cat.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-60"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#131315] via-[#131315]/20 to-transparent" />
                <div className="absolute bottom-6 left-6 z-10">
                  <p className="text-[10px] font-bold text-[#aef0ff] uppercase tracking-[0.2em] mb-1">
                    {cat.tag}
                  </p>
                  <h3 className="text-2xl font-bold text-[#e5e1e4] leading-tight">
                    {cat.title}
                    <br />
                    <span className="text-lg font-medium opacity-60 font-serif">{cat.amharic}</span>
                  </h3>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Search Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-12">
        {/* Results Section (8 Columns) */}
        <div className="xl:col-span-8 space-y-12">
          {/* Songs Section */}
          <section>
            <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
              <h3 className="text-xl font-bold text-[#e5e1e4]">
                {t('songs')}
              </h3>
              <div className="flex gap-2">
                <span className="px-3 py-1 bg-[#00ddfa]/10 text-[#00ddfa] border border-[#00ddfa]/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  Top Match
                </span>
              </div>
            </div>

            <div className="space-y-1">
              {songs.length > 0 ? (
                songs.map((song) => {
                  const isCurrent = currentSong?.id === song.id;
                  const isLiked = likedSongIds.has(song.id);

                  return (
                    <div
                      key={song.id}
                      onClick={() => playSong(song, songs)}
                      className={`group flex items-center justify-between p-4 rounded-2xl transition-all cursor-pointer ${
                        isCurrent ? 'bg-[#1c1b1d] border border-[#00ddfa]/30' : 'hover:bg-[#1c1b1d]'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/10">
                          <img
                            src={song.coverUrl}
                            alt={song.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div
                            className={`absolute inset-0 bg-black/60 flex items-center justify-center transition-opacity ${
                              isCurrent && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            <Play className="w-6 h-6 text-white fill-white" />
                          </div>
                        </div>

                        <div className="min-w-0">
                          <h4 className="font-bold text-[#e5e1e4] group-hover:text-[#00ddfa] transition-colors truncate flex items-center gap-2">
                            <span>{song.title}</span>
                            {song.amharicTitle && (
                              <span className="text-[#bac9cd] font-normal text-xs opacity-50 font-serif truncate">
                                | {song.amharicTitle}
                              </span>
                            )}
                          </h4>
                          <p className="text-xs font-medium text-[#bac9cd]/60 truncate mt-0.5">
                            {song.artistName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6 text-[#bac9cd]/60 shrink-0">
                        <span className="text-xs font-mono">{formatTime(song.duration)}</span>
                        <button
                          onClick={(e) => toggleLike(e, song.id)}
                          className={`transition-colors cursor-pointer ${
                            isLiked ? 'text-red-500 fill-red-500' : 'hover:text-red-500'
                          }`}
                        >
                          <Heart className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-white transition-colors cursor-pointer"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center bg-[#1c1b1d]/40 rounded-2xl border border-white/5 text-[#bac9cd]/40 text-xs">
                  No tracks found for "{query}". Try searching for Aster Aweke, Teddy Afro, or Ethio-Jazz.
                </div>
              )}
            </div>
          </section>

          {/* Artists Section */}
          <section>
            <h3 className="text-xl font-bold text-[#e5e1e4] mb-8">
              {t('artists')}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
              {filteredArtists.map((artist) => (
                <div
                  key={artist.id}
                  onClick={() => setQuery(artist.stageName || artist.name)}
                  className="group flex flex-col items-center text-center gap-4 cursor-pointer transition-transform hover:scale-102"
                >
                  <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-white/10 group-hover:border-[#00ddfa]/40 transition-all duration-500 p-1 bg-[#201f22] shadow-lg">
                    <img
                      src={artist.imageUrl}
                      alt={artist.name}
                      className="w-full h-full object-cover rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#e5e1e4] group-hover:text-[#00ddfa] transition-colors">
                      {artist.stageName || artist.name}
                    </h4>
                    <p className="text-[10px] font-bold text-[#bac9cd]/40 uppercase tracking-widest mt-0.5">
                      Artist
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar Widgets (4 Columns) */}
        <aside className="xl:col-span-4 space-y-12">
          {/* Recent Searches */}
          <div className="bg-[#1c1b1d]/40 p-8 rounded-[32px] border border-white/10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-[#e5e1e4]">
                Recent <span className="text-xs font-medium text-[#bac9cd] opacity-40">ያለፉ ፍለጋዎች</span>
              </h3>
              {recentSearches.length > 0 && (
                <button
                  onClick={clearRecentSearches}
                  className="text-[10px] font-bold text-[#00ddfa] uppercase tracking-wider hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {recentSearches.length > 0 ? (
                recentSearches.map((tag) => (
                  <div
                    key={tag}
                    onClick={() => setQuery(tag)}
                    className="flex items-center gap-2 px-4 py-2 bg-[#131315]/50 rounded-full border border-white/10 hover:border-[#00ddfa]/40 transition-colors cursor-pointer group"
                  >
                    <span className="text-xs font-medium text-[#e5e1e4]/80 group-hover:text-white">
                      {tag}
                    </span>
                    <button
                      onClick={(e) => removeRecentSearch(e, tag)}
                      className="text-[#bac9cd] opacity-30 group-hover:text-red-500 group-hover:opacity-100 transition-all cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#bac9cd]/30 italic">No recent search history.</p>
              )}
            </div>
          </div>

          {/* Featured Playlists */}
          <div className="space-y-6">
            <h3 className="font-bold text-[#e5e1e4]">Featured Playlists</h3>
            <div className="grid grid-cols-1 gap-4">
              {featuredPlaylists.map((pl) => (
                <div
                  key={pl.id}
                  onClick={() => setQuery(pl.title)}
                  className="group flex items-center gap-4 p-4 rounded-2xl bg-[#1c1b1d]/20 border border-white/5 hover:bg-[#1c1b1d] transition-all cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 shadow-lg border border-white/10">
                    <img
                      src={pl.coverUrl}
                      alt={pl.title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#e5e1e4] group-hover:text-[#00ddfa] transition-colors">
                      {pl.title}
                    </h4>
                    <p className="text-[10px] font-bold text-[#bac9cd]/40 uppercase tracking-widest mt-1">
                      {pl.subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
