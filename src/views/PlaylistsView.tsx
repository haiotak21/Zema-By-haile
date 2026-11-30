import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Shuffle,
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


export const PlaylistsView: React.FC = () => {
  const { currentSong, isPlaying, playSong, togglePlay, downloadSong, offlineTracks } = usePlayer();
  const { t } = useLanguage();

  // Real published songs, newest first ("New on Zema"). Users' own playlists live in the Library.
  const [tracks, setTracks] = useState<(Song & { albumName: string; dateAdded: string })[]>([]);

  useEffect(() => {
    // Attempt to load extra songs from backend if available
    fetch('/api/songs')
      .then((res) => res.json())
      .then((fetchedSongs: Song[]) => {
        if (fetchedSongs && fetchedSongs.length > 0) {
          const formatted = fetchedSongs.map((s, idx) => ({
            ...s,
            albumName: s.genre ? `${s.genre} Selection` : 'Single',
            dateAdded: s.releaseDate ? new Date(`${s.releaseDate}T12:00:00Z`).toLocaleDateString() : '',
          }));
          setTracks(formatted);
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
                backgroundImage: tracks[0] ? `url('${tracks[0].coverUrl}')` : undefined,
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
              New on Zema
            </h1>
            <div className="flex items-center gap-2 flex-wrap text-sm text-[#bac9cd]">
              <img
                className="w-6 h-6 rounded-full object-cover border border-[#00daf6]/40"
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200"
                alt="Curator Avatar"
              />
              <span className="font-bold text-white">Zema</span>
              <span className="text-white/30">•</span>
              <span>
                {tracks.length} songs, {Math.round(tracks.reduce((m, x) => m + (x.duration || 0), 0) / 60)} min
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
