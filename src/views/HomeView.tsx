import React, { useEffect, useState } from 'react';
import { Play, Pause, Sparkles, Flame, Radio, Mic2 } from 'lucide-react';
import { Song, Artist } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';

const DEFAULT_TRENDING = [
  {
    id: 'tr-1',
    title: 'Zelesegna Beats',
    artistName: 'Rophnan',
    amharicTitle: 'ዘለሰኛ ቢትስ',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD3B3ahwHTuoTi_NltHAmGEuGHNys3xmMC7-UUjs-tsdNeUmi_0g57N3t6CHal-wLIYMxTrHNyy7kB5uiBNjj77ApjfhWQ3Pd0rBw9m40Nf_4pAsi3DfAhQayuJda2ab2uV-97E4g4Ab636trSVRf3X41k9aKVEsA51-gTjYWcTZCJR_Kr6UD5Qnhms7HVLzVDuvHzgI3cp8JU1AmEebyAUqD6n6jJEhW-RuHA3j9KWIAY54wEhY-JxHITyn4RiLses2vOHPrO-XDc',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
    duration: 230,
    artistId: 'artist-1',
    genre: 'Ethio-Pop',
    playCount: 125000,
    approved: true,
    releaseDate: '2023-11-01',
  },
  {
    id: 'tr-2',
    title: 'Addis Jazz Nights',
    artistName: 'Mulatu Astatke',
    amharicTitle: 'አዲስ ጃዝ ናይትስ',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDa_yXZd5s6o5ispTR-7Id3d41dVtUBexVDLLAEiuZxjKJKo-vTWeemYhDc_JwNVN7OMGb6TVJyZ0w63-B7xcIWmVB9cl8QgekvVgyr6vkcAXK4A7nHOKp7yggGlr1LhSfYdtdUaIAwWWqXaf_1pIUTfuBJyf6m0SiMcWr5vlOus1GWmlX54kAFx79o1E1cBz3dMt6W0ziYsxQQQz_n-9X2HO3vaeQ-pqPCGBzKMlc_Is2l9zAFeuwQsZNdY9FWE5HniuLtdUzu3t4',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
    duration: 285,
    artistId: 'artist-2',
    genre: 'Ethio-Jazz',
    playCount: 340000,
    approved: true,
    releaseDate: '2022-05-15',
  },
  {
    id: 'tr-3',
    title: 'Semay',
    artistName: 'Betty G',
    amharicTitle: 'ሰማይ',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAtHqekxiuXpuhW_BhwtU6d6eNtGKP-1wlZyxTRLawHfbsRE0D_RSQ3OzH8TB5o7Ovo97lUWgL6BcZuPG6Kden_s9mgHg4kj4CzFTwiyUtAY7qKX6c7C4L45FgG1clkYW4nhWcH808SQ3T7VrNoRGWIbzUbFH4zHCQoZ_85tpI3hm2rr5oC-CcWhhBfC18Q2a6xyGGoOxVmqxM9tkyamWxVPe8wEeFmRLPEMJW7HaAXwnAHhxS2DgD7S9hoknHUnV85miHKzLYNQ0Q',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
    duration: 210,
    artistId: 'artist-3',
    genre: 'Ethio-Soul',
    playCount: 198000,
    approved: true,
    releaseDate: '2023-01-20',
  },
  {
    id: 'tr-4',
    title: 'Piassa Street',
    artistName: 'Addis Crew',
    amharicTitle: 'ፒያሳ',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCIXP9TGveE8yYICvPRi3ZxsHL8FtqV7mvaC2exbdfrYZr3aciV7illQJmKk-NmACyxCxbdBVaAhjwz3lwAFjXndGFU_OP2VxXOW2deoZORSexh7N5LT4UDZodoyTopSSze8bckf7_RHg0O4kjbQjI4o5FXhEcN7t_bLgjuPa-j4pdOOtydPk5apZwS0JVY2XMzMsWrcXrj-ZSYwvAIYc-_8C3HJx3HAVAf0k7C8wOYzzCDWBcqufhemkVzC34ISIcqIN_fLg1gpt4',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
    duration: 195,
    artistId: 'artist-4',
    genre: 'Hip-Hop',
    playCount: 88000,
    approved: true,
    releaseDate: '2023-08-10',
  },
  {
    id: 'tr-5',
    title: 'Mezmur Mix',
    artistName: 'Vocal Harmony',
    amharicTitle: 'መዝሙር',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDf2w4wb5J1OTvEWvS2xd-QFB0QFCMXgUvZOBqcYPH1EW9tMm1UhwG-Xy0iY7uusvxVHrsvAl_H7P2-I4VbwIgou2yQXuw2BNYfzoBkMP3DfxvhdF-H7iEg3xz0yyHkIY80DKItaRsoCraQlu0REJZnZvociiFHQq0r9NhShm1E4fDyRpLqWEa6W3CaynqBAz1-5NY9uTdD-hmcq1OprcVJ8K5hxS99uJ7RCmoYyqiH_UBIZgRIoLUSA3arc1LSiH_4wapsNV_7mn4',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
    duration: 250,
    artistId: 'artist-5',
    genre: 'Gospel',
    playCount: 142000,
    approved: true,
    releaseDate: '2023-04-12',
  },
];

export const HomeView: React.FC<{ onNavigateToArtist?: (artistId: string) => void }> = ({
  onNavigateToArtist,
}) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const { t } = useLanguage();

  const [songs, setSongs] = useState<Song[]>(DEFAULT_TRENDING);
  const [artists, setArtists] = useState<Artist[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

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
    }
  };

  const heroSong: Song = {
    id: 'aster-aweke-hero',
    title: 'Aster Aweke: The Legend Continues',
    amharicTitle: 'አስቴር አወቀ',
    artistId: 'aster-1',
    artistName: 'Aster Aweke',
    genre: 'Ethio-Soul',
    duration: 260,
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDVMkaVPnW-0G_1DqD914oWiD-dz9V0WJZ4bRNIT_fS6IclD14CxBrBCJphqKilKQjJ2xDci-AwVHc6gafsUMyRqyKhHBwfQxRqHVFtctX0mgye6lYBDF_LgkeLLVVAOfb0hO6FiRmlj4Ut4mw8-6tLwCiFrgiKPDZgPT_dKlmYcn_UfkcEjzW2kFmjuz4cjDdrg-7OPmEADkemFMZ8hpxDRjkBMxS5rRdFX7Ef2WEK8HyXOa3LZFmmfeNCaBwA2Vy9lf8_8RzhmKs',
    playCount: 1500000,
    approved: true,
    releaseDate: '2023-12-01',
  };

  const isHeroPlaying = currentSong?.id === heroSong.id && isPlaying;

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Carousel Section */}
      <section className="relative h-[420px] rounded-2xl overflow-hidden group shadow-2xl border border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
          style={{
            backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuDVMkaVPnW-0G_1DqD914oWiD-dz9V0WJZ4bRNIT_fS6IclD14CxBrBCJphqKilKQjJ2xDci-AwVHc6gafsUMyRqyKhHBwfQxRqHVFtctX0mgye6lYBDF_LgkeLLVVAOfb0hO6FiRmlj4Ut4mw8-6tLwCiFrgiKPDZgPT_dKlmYcn_UfkcEjzW2kFmjuz4cjDdrg-7OPmEADkemFMZ8hpxDRjkBMxS5rRdFX7Ef2WEK8HyXOa3LZFmmfeNCaBwA2Vy9lf8_8RzhmKs')`,
          }}
        />
        {/* Hero Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-[#0b0b0b]/60 to-transparent" />

        <div className="absolute bottom-0 left-0 p-8 w-full md:w-2/3 z-10">
          <div className="flex items-center gap-2 mb-4 bg-black/40 backdrop-blur-md w-fit px-3 py-1 rounded-full border border-[#FFD700]/30">
            <Sparkles className="w-4 h-4 text-[#FFD700]" />
            <span className="text-[#FFD700] text-[10px] font-bold uppercase tracking-widest">
              {t('trendingEthiopia')}
            </span>
          </div>

          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-2 leading-tight tracking-tight">
            Aster Aweke: The Legend Continues{' '}
            <span className="text-[#FFD700] font-normal font-serif">(አስቴር አወቀ)</span>
          </h2>

          <p className="text-[#bac9cd] text-sm md:text-base mb-8 line-clamp-2 max-w-xl leading-relaxed">
            Experience Aster Aweke's masterpiece with synchronized LRC lyrics & low-data stream
            optimization. Discover the fusion of tradition and contemporary rhythms.
          </p>

          <div className="flex items-center gap-4">
            <button
              onClick={() => (isHeroPlaying ? togglePlay() : playSong(heroSong, [heroSong, ...songs]))}
              className="bg-[#FFD700] hover:bg-[#ffe234] text-black px-10 py-3 rounded-full font-bold flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#FFD700]/20 cursor-pointer"
            >
              {isHeroPlaying ? (
                <Pause className="w-5 h-5 fill-black" />
              ) : (
                <Play className="w-5 h-5 fill-black ml-0.5" />
              )}
              <span>{t('playNow')}</span>
            </button>

            <button
              onClick={() => onNavigateToArtist && onNavigateToArtist('aster-1')}
              className="border border-white/20 backdrop-blur-md text-white px-8 py-3 rounded-full font-bold hover:bg-white/10 transition-all cursor-pointer"
            >
              {t('viewProfile')}
            </button>
          </div>
        </div>

        {/* Carousel Dots */}
        <div className="absolute bottom-8 right-8 flex gap-2 z-10">
          <div className="w-12 h-1 bg-[#FFD700] rounded-full" />
          <div className="w-3 h-1 bg-white/30 rounded-full" />
          <div className="w-3 h-1 bg-white/30 rounded-full" />
        </div>
      </section>

      {/* Trending Section */}
      <section className="space-y-6">
        <div className="flex justify-between items-end">
          <div className="flex items-center gap-3">
            <Flame className="w-6 h-6 text-[#FFD700]" />
            <h3 className="text-2xl font-bold text-white">{t('trendingEthiopia')}</h3>
          </div>
          <button className="text-[#00daf6] text-xs font-mono font-bold hover:underline cursor-pointer">
            {t('viewAll')}
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {DEFAULT_TRENDING.map((cardSong) => {
            const isCurrent = currentSong?.id === cardSong.id;
            const isThisPlaying = isCurrent && isPlaying;

            return (
              <div
                key={cardSong.id}
                onClick={() =>
                  isCurrent ? togglePlay() : playSong(cardSong, DEFAULT_TRENDING)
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

      {/* Ethio-Jazz & Classics Section */}
      {songs.length > 0 && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-[#FFD700]" />
            <h3 className="text-xl font-bold text-white">{t('classicsTizita')}</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {songs.slice(0, 4).map((song) => {
              const isCurrent = currentSong?.id === song.id;
              const isThisPlaying = isCurrent && isPlaying;

              return (
                <div
                  key={song.id}
                  onClick={() => (isCurrent ? togglePlay() : playSong(song, songs))}
                  className="flex items-center justify-between p-4 rounded-xl bg-[#201f22]/40 border border-white/5 hover:bg-[#201f22] transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={song.coverUrl}
                      alt={song.title}
                      className="w-12 h-12 rounded-lg object-cover border border-white/10"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-white group-hover:text-[#FFD700] transition-colors truncate">
                        {song.title}{' '}
                        {song.amharicTitle && (
                          <span className="text-[#00daf6] font-normal text-xs ml-1 font-serif">
                            ({song.amharicTitle})
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-[#bac9cd] truncate">{song.artistName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-[#bac9cd]/50 hidden sm:inline">
                      {song.genre}
                    </span>
                    <button className="w-8 h-8 rounded-full bg-white/10 group-hover:bg-[#FFD700] group-hover:text-black flex items-center justify-center transition-colors">
                      {isThisPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                </div>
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
