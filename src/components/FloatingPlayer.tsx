import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  VolumeX,
  Heart,
  MessageSquare,
  PictureInPicture2,
  Download,
  ListMusic,
  Maximize2,
  Check,
  Loader2,
  X,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { formatTime } from '../utils/lrcParser';

interface FloatingPlayerProps {
  openLyrics: () => void;
}

export const FloatingPlayer: React.FC<FloatingPlayerProps> = ({ openLyrics }) => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    isRepeat,
    togglePlay,
    pauseSong,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    nextTrack,
    prevTrack,
    downloadSong,
    offlineTracks,
    downloadProgress,
  } = usePlayer();

  const [isLiked, setIsLiked] = useState(true);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  useEffect(() => {
    if (currentSong) {
      setIsDismissed(false);
    }
  }, [currentSong?.id]);

  if (!currentSong || isDismissed) return null;

  const handleCancelPlayer = () => {
    pauseSong();
    setIsDismissed(true);
  };

  const isDownloaded = offlineTracks.some((t) => t.song.id === currentSong.id);
  const isDownloading = !!downloadProgress[currentSong.id];

  return (
    <footer className="fixed bottom-0 left-0 w-full flex justify-between items-center px-6 py-3 bg-[#0b0b0b]/95 backdrop-blur-2xl z-50 h-24 border-t border-white/10 shadow-2xl select-none">
      {/* Currently Playing Song Info */}
      <div className="flex items-center gap-4 w-1/4 min-w-0">
        <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-white/10 shadow-lg">
          <img
            src={currentSong.coverUrl}
            alt={currentSong.title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="min-w-0">
          <h5 className="font-bold text-sm text-[#e5e1e4] truncate flex items-center gap-1.5">
            <span>{currentSong.title}</span>
            {currentSong.amharicTitle && (
              <span className="text-[#00ddfa] text-xs font-serif font-normal truncate">
                ({currentSong.amharicTitle})
              </span>
            )}
          </h5>
          <p className="text-[#bac9cd] text-xs truncate mt-0.5">{currentSong.artistName}</p>
        </div>
        <button
          onClick={() => setIsLiked(!isLiked)}
          className={`transition-colors cursor-pointer shrink-0 ${
            isLiked ? 'text-red-500 fill-red-500' : 'text-[#bac9cd] hover:text-[#00ddfa]'
          }`}
          title="Favorite"
        >
          <Heart className="w-5 h-5" />
        </button>
      </div>

      {/* Main Player Controls & Progress Timeline Bar */}
      <div className="flex flex-col items-center gap-2 w-2/4">
        {/* Playback Control Icons */}
        <div className="flex items-center gap-6 mb-1">
          <button
            onClick={toggleShuffle}
            className={`transition-colors cursor-pointer ${
              isShuffle ? 'text-[#00ddfa]' : 'text-[#bac9cd] hover:text-white'
            }`}
            title="Shuffle"
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            onClick={prevTrack}
            className="text-[#bac9cd] hover:text-white transition-colors cursor-pointer"
            title="Previous"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          {/* Cyan Styled Main Play/Pause Button */}
          <button
            onClick={togglePlay}
            className="w-14 h-10 rounded-xl bg-[#00ddfa] hover:bg-[#00daf6] text-black flex items-center justify-center hover:scale-105 transition-transform shadow-lg shadow-[#00ddfa]/20 cursor-pointer"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-black" />
            ) : (
              <Play className="w-5 h-5 fill-black ml-0.5" />
            )}
          </button>

          <button
            onClick={nextTrack}
            className="text-[#bac9cd] hover:text-white transition-colors cursor-pointer"
            title="Next"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          <button
            onClick={toggleRepeat}
            className={`transition-colors cursor-pointer ${
              isRepeat ? 'text-[#00ddfa]' : 'text-[#bac9cd] hover:text-white'
            }`}
            title="Repeat"
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>

        {/* Timeline Slider with Cyan Filled Width */}
        <div className="w-full max-w-lg flex items-center gap-3">
          <span className="text-[11px] text-[#bac9cd] font-mono">{formatTime(currentTime)}</span>
          <div className="flex-grow h-1 bg-white/10 rounded-full relative cursor-pointer group">
            <input
              type="range"
              min={0}
              max={duration || 210}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
            />
            <div
              className="absolute left-0 top-0 h-full bg-[#00ddfa] rounded-full transition-all"
              style={{ width: `${((currentTime / (duration || 210)) * 100).toFixed(1)}%` }}
            />
          </div>
          <span className="text-[11px] text-[#bac9cd] font-mono">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Volume & Extra Tools */}
      <div className="flex items-center justify-end gap-3 w-1/4">
        <div className="flex items-center justify-end gap-3.5">
          {/* Lyrics Chat Bubble */}
          <button
            onClick={openLyrics}
            className="text-[#bac9cd] hover:text-[#00ddfa] transition-colors cursor-pointer"
            title="Lyrics & Audio Sync"
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          {/* Picture in Picture */}
          <button
            className="text-[#bac9cd] hover:text-white transition-colors cursor-pointer hidden sm:block"
            title="Picture-in-Picture"
          >
            <PictureInPicture2 className="w-5 h-5" />
          </button>

          {/* Download for Offline */}
          <button
            onClick={() => downloadSong(currentSong)}
            disabled={isDownloaded || isDownloading}
            className="text-[#bac9cd] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            title={isDownloaded ? 'Downloaded Offline' : 'Download Song'}
          >
            {isDownloaded ? (
              <Check className="w-5 h-5 text-green-400" />
            ) : isDownloading ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#00ddfa]" />
            ) : (
              <Download className="w-5 h-5" />
            )}
          </button>

          {/* Play Queue */}
          <button
            className="text-[#bac9cd] hover:text-white transition-colors cursor-pointer hidden lg:block"
            title="Playing Queue"
          >
            <ListMusic className="w-5 h-5" />
          </button>

          {/* Volume Control */}
          <div className="hidden md:flex items-center gap-2 group">
            <button onClick={toggleMute} className="text-[#bac9cd] hover:text-white cursor-pointer">
              {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <div className="w-20 h-1 bg-white/10 rounded-full overflow-hidden relative cursor-pointer">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
              />
              <div
                className="h-full bg-[#bac9cd] group-hover:bg-[#00ddfa] transition-colors"
                style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
              />
            </div>
          </div>

          {/* Fullscreen Mode */}
          <button
            className="text-[#bac9cd] hover:text-white transition-colors cursor-pointer hidden xl:block"
            title="Full Screen"
          >
            <Maximize2 className="w-5 h-5" />
          </button>

          {/* Cancel / Close Player Button */}
          <button
            onClick={handleCancelPlayer}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-pointer shrink-0 ml-2"
            title="Cancel / Close Player"
          >
            <X className="w-5 h-5 text-red-400 hover:scale-110 transition-transform" />
          </button>
        </div>
      </div>
    </footer>
  );
};
