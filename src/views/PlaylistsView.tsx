import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Shuffle,
  Heart,
  Download,
  MoreHorizontal,
  Clock,
  CheckCircle,
  Edit,
  Music,
} from 'lucide-react';
import { Song } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { formatTime } from '../utils/lrcParser';

const DEFAULT_PLAYLIST_TRACKS: (Song & { albumName: string; dateAdded: string })[] = [
  {
    id: 'pl-track-1',
    title: 'Tizita Modern',
    artistName: 'Mulatu Astatke',
    amharicTitle: 'ትዝታ ሞደርን',
    albumName: 'Ethio Jazz Vol. 1',
    dateAdded: '2 days ago',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDJs1MnHytkMFd7fJ-c-zIRfzFwiJ-EUikIQR2vPs3Lm7S8FDq_W_3wrsgBclJt2bPxzfipVhT1eTCUw8MfdJ4RqzqDepl9S3KFUTZCDby_1HKvnjDCKqsL9xhM0AqnTftrQwaCfrjQL1TQCwz1EaNdiZ26FlDfhfnGmAuQNtgVTXLvDeUp3B4sdlXNXMYyBmQRK1mswSVNhoPXThEq2AbDbMRZk35Kcul93HtIled_LU9_Zbq4Agxny_K0SPnE4a_jGDMXO-qSnu8',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
    duration: 272,
    artistId: 'artist-1',
    genre: 'Ethio-Jazz',
    playCount: 184000,
    approved: true,
    releaseDate: '2024-01-15',
  },
  {
    id: 'pl-track-2',
    title: 'Blue Nile Sunset',
    artistName: 'Aster Aweke',
    amharicTitle: 'ብሉ ናይል ሳንሴት',
    albumName: 'Ewedhalu',
    dateAdded: 'Jan 12, 2024',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBNliBL83rbA16BGrtnLD0KshqaNYQsZl2qbhA1pS9GJXKW_td_sEdOxO9jEv4eS-rln2UIL1f8eVnlYVkV_yFWMYbw56h5ESpDN4aPfV_FAhfkVJRt3ng34DibnPUJ7X8FWptzp0G58ijkPNKhHpK6533Rrf3TbRU38H_ZU3cbBvxOeysxgxHQ79RLP5MROl-WSDLNZXS30aCdzSHiFfBwnP9NHwQwwutYY3XTb5K2Et6__lq0VmTKjBmPMxrTGPeLH6Bh0LahkP4',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
    duration: 238,
    artistId: 'artist-2',
    genre: 'Ethio-Pop',
    playCount: 290000,
    approved: true,
    releaseDate: '2024-01-12',
  },
  {
    id: 'pl-track-3',
    title: 'Addis Express',
    artistName: 'Teddy Afro',
    amharicTitle: 'አዲስ ኤክስፕረስ',
    albumName: 'Ethiopia',
    dateAdded: 'Jan 10, 2024',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBJuEaK99HBccWOS37RsUKFg06z2v-WEuQIbsL5KqoU5DXerDmjqhwknp_meWuxKSMYvP1-ydPnCVu8ucnu2aXYv6dUUEzLuKtm3EYsTE4WJhMI_VavFZ1f_jXMixx4UpHNmowcYnCV6-cjhAg3yr1rGA18AAh10-2cZI-CA7GEdfxIRMWEuOoM7KYTzm8fPeTmmuT-C-K6rMEi_Lozku4HFw-R3jl8uuCc0agGazQBXImc-ah19nxQVjjgfBQ9xYe8DbhJyWo_Sjs',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
    duration: 312,
    artistId: 'artist-3',
    genre: 'Ethio-Pop',
    playCount: 450000,
    approved: true,
    releaseDate: '2024-01-10',
  },
  {
    id: 'pl-track-4',
    title: 'Masinko Soul',
    artistName: 'Hamelmal Abate',
    amharicTitle: 'ማሲንቆ ሶል',
    albumName: 'Golden Voices',
    dateAdded: 'Jan 8, 2024',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDP2GV6elKQCMA3iKqACT1MEc5co8PQ2lZTG2M72KWY2cfB5i9Ci5THYybjplyXqwU1LOQY1vVgOWFE_s-hlETX565YzdO6-1NMalkdUI0k-Cpl-DMDMZ3O4YdFeTRPMdlgTt4aqFB0cI3-jBuOUwV_dh4UKfEVvd8A2eXxcd1fZPNMoHB7h_d9fqEK6Rew4EXuADMw65V95uOheGERpcMH7NBSaTLFPugugvdxImL9cLZS3lBBcz0i4aKPAsu5ydbcwCCEAg75mdw',
    fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
    duration: 285,
    artistId: 'artist-4',
    genre: 'Traditional',
    playCount: 160000,
    approved: true,
    releaseDate: '2024-01-08',
  },
];

export const PlaylistsView: React.FC = () => {
  const { currentSong, isPlaying, playSong, togglePlay, downloadSong, offlineTracks } = usePlayer();
  const { t } = useLanguage();

  const [tracks, setTracks] = useState<(Song & { albumName: string; dateAdded: string })[]>(
    DEFAULT_PLAYLIST_TRACKS
  );
  const [isLiked, setIsLiked] = useState<boolean>(true);
  const [likeCount, setLikeCount] = useState<number>(12402);

  useEffect(() => {
    // Attempt to load extra songs from backend if available
    fetch('/api/songs')
      .then((res) => res.json())
      .then((fetchedSongs: Song[]) => {
        if (fetchedSongs && fetchedSongs.length > 0) {
          const formatted = fetchedSongs.map((s, idx) => ({
            ...s,
            albumName: s.genre ? `${s.genre} Selection` : 'Single',
            dateAdded: `${idx + 1} days ago`,
          }));
          setTracks((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const newOnly = formatted.filter((f) => !existingIds.has(f.id));
            return [...prev, ...newOnly];
          });
        }
      })
      .catch(() => {});
  }, []);

  const handlePlayAll = () => {
    if (tracks.length > 0) {
      if (currentSong && tracks.some((tr) => tr.id === currentSong.id)) {
        togglePlay();
      } else {
        playSong(tracks[0], tracks);
      }
    }
  };

  const toggleLikePlaylist = () => {
    setIsLiked((prev) => !prev);
    setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1));
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Header Section */}
      <section className="relative pt-4 pb-4 overflow-hidden">
        {/* Background Gradient Decoration */}
        <div className="absolute top-0 left-0 w-full h-[320px] bg-gradient-to-b from-[#00ddfa]/10 to-transparent pointer-events-none rounded-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row items-end gap-8">
          <div className="w-56 h-56 sm:w-64 sm:h-64 shadow-2xl rounded-2xl overflow-hidden group relative shrink-0 border border-white/10">
            <div
              className="w-full h-full bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              style={{
                backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuBwAzEf4e3cx2T68NoptiwjnLoY_7gAGU65pNdSkBd8SsYTs3sWgVQM_cK6A64WKHPIHLJFwLDzXuVMzPZFd8i2zSeOAkaHtdjMssa25GLFXjMWk5IYc64xk2zp0lfgpeiooyZ7SsADRGN9eV2Sb6ExK8hUtzQbZ9r3ec8iD2txsFQ7VkpieZ0MnAo7QICzAniygNNzAqSGswxhySY6VuLxRrBE6eSa2HNoxgCqKzCPP0RT5ZpGpCk46iBYBN4BFxhLInK6V3w-fWA')`,
              }}
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
              <Edit className="w-10 h-10 text-white" />
            </div>
          </div>

          <div className="flex-1 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#00daf6]">
              {t('playlists')}
            </span>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
              Addis Vibes
            </h1>
            <div className="flex items-center gap-2 flex-wrap text-sm text-[#bac9cd]">
              <img
                className="w-6 h-6 rounded-full object-cover border border-[#00daf6]/40"
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200"
                alt="Curator Avatar"
              />
              <span className="font-bold text-white">Zema Editorial</span>
              <span className="text-white/30">•</span>
              <span>{tracks.length} songs, 2 hr 45 min</span>
              <span className="text-white/30">•</span>
              <span className="text-[#00daf6] font-semibold">
                {likeCount.toLocaleString()} Likes
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Action Bar */}
      <section className="py-2 sticky top-20 z-30 bg-[#131315]/90 backdrop-blur-md rounded-2xl">
        <div className="flex items-center gap-6">
          <button
            onClick={handlePlayAll}
            className="w-14 h-14 rounded-full bg-[#00ddfa] text-[#001f25] flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg cursor-pointer"
          >
            {isPlaying && currentSong && tracks.some((t) => t.id === currentSong.id) ? (
              <Pause className="w-7 h-7 fill-current" />
            ) : (
              <Play className="w-7 h-7 fill-current ml-1" />
            )}
          </button>

          <button
            onClick={handlePlayAll}
            className="text-[#859397] hover:text-white transition-colors cursor-pointer"
            title="Shuffle"
          >
            <Shuffle className="w-6 h-6" />
          </button>

          <button
            onClick={toggleLikePlaylist}
            className={`transition-colors cursor-pointer ${
              isLiked ? 'text-[#00daf6]' : 'text-[#859397] hover:text-white'
            }`}
            title="Save to Library"
          >
            <Heart className={`w-6 h-6 ${isLiked ? 'fill-current' : ''}`} />
          </button>

          <button
            onClick={() => {
              tracks.forEach((tr) => downloadSong(tr));
            }}
            className="text-[#859397] hover:text-white transition-colors cursor-pointer"
            title="Download for offline"
          >
            <Download className="w-6 h-6" />
          </button>

          <button
            className="text-[#859397] hover:text-white transition-colors cursor-pointer"
            title="More Options"
          >
            <MoreHorizontal className="w-6 h-6" />
          </button>
        </div>
      </section>

      {/* Tracklist Table */}
      <section className="bg-[#1c1b1d]/60 border border-white/5 rounded-2xl p-4 shadow-xl">
        {/* Table Header */}
        <div className="grid grid-cols-[40px_1fr_1fr_120px_60px] gap-4 px-4 py-3 border-b border-white/10 text-xs font-mono font-bold text-[#859397] uppercase tracking-wider">
          <span>#</span>
          <span>Title</span>
          <span className="hidden md:block">Album</span>
          <span className="hidden sm:block">Date Added</span>
          <span className="text-right flex justify-end">
            <Clock className="w-4 h-4" />
          </span>
        </div>

        {/* Track Rows */}
        <div className="mt-2 space-y-1">
          {tracks.map((track, idx) => {
            const isCurrent = currentSong?.id === track.id;
            const isSavedOffline = offlineTracks.some((ot) => ot.song.id === track.id);

            return (
              <div
                key={track.id}
                onClick={() => playSong(track, tracks)}
                className={`grid grid-cols-[40px_1fr_1fr_120px_60px] gap-4 px-4 py-3 items-center rounded-xl cursor-pointer transition-all group ${
                  isCurrent
                    ? 'bg-[#353437]/70 border-l-4 border-[#00daf6] text-[#00daf6]'
                    : 'hover:bg-[#353437]/50 border-l-4 border-transparent text-[#e5e1e4]'
                }`}
              >
                {/* Index / Play Indicator */}
                <div className="flex items-center">
                  {isCurrent && isPlaying ? (
                    <span className="text-[#00daf6] font-bold text-xs animate-pulse">
                      <Music className="w-4 h-4 animate-bounce" />
                    </span>
                  ) : (
                    <>
                      <span className={`group-hover:hidden text-xs font-mono ${isCurrent ? 'text-[#00daf6] font-bold' : 'text-[#859397]'}`}>
                        {idx + 1}
                      </span>
                      <Play className="w-4 h-4 hidden group-hover:block text-white fill-white" />
                    </>
                  )}
                </div>

                {/* Title & Artist */}
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold truncate ${
                        isCurrent ? 'text-[#00daf6]' : 'text-white'
                      }`}
                    >
                      {track.title}{' '}
                      {track.amharicTitle && (
                        <span className="text-xs font-normal text-[#bac9cd]/50 ml-1">
                          ({track.amharicTitle})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#859397] truncate group-hover:text-[#bac9cd] transition-colors">
                      {track.artistName}
                    </p>
                  </div>
                </div>

                {/* Album Name */}
                <div className="hidden md:block text-xs text-[#bac9cd]/70 truncate">
                  {track.albumName}
                </div>

                {/* Date Added */}
                <div className="hidden sm:block text-xs text-[#859397]">
                  {track.dateAdded}
                </div>

                {/* Duration & Offline indicator */}
                <div className="text-right text-xs font-mono text-[#859397] flex items-center justify-end gap-2">
                  {isSavedOffline && <CheckCircle className="w-3.5 h-3.5 text-[#00daf6]" />}
                  <span>{formatTime(track.duration || 0)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
