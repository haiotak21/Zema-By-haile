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
  Share2,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { shareLink } from '../lib/share';
import { AddToPlaylistButton } from './AddToPlaylist';
import { songPath } from '../lib/useUrlTab';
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
    downloadErrors,
  } = usePlayer();

  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const [isLiked, setIsLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  // AI previews and private AI tracks aren't catalog songs: they can't be liked or shared.
  const isCatalogSong = Boolean(currentSong && !currentSong.id.startsWith('ai-'));

  // The heart shows the real, saved like state.
  useEffect(() => {
    setIsLiked(false);
    if (!currentSong || !signedIn || !isCatalogSong) return;
    let cancelled = false;
    fetch(`/api/songs/${encodeURIComponent(currentSong.id)}/liked`)
      .then((r) => (r.ok ? r.json() : { liked: false }))
      .then((d) => !cancelled && setIsLiked(Boolean(d.liked)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentSong?.id, signedIn, isCatalogSong]);

  const toggleLike = async () => {
    if (!currentSong || likeBusy) return;
    if (!signedIn) {
      setShareMsg('Sign in to like songs');
      setTimeout(() => setShareMsg(null), 2500);
      return;
    }
    setLikeBusy(true);
    setIsLiked((v) => !v); // feels instant; corrected by the server's answer
    try {
      const r = await fetch(`/api/songs/${encodeURIComponent(currentSong.id)}/like`, { method: 'POST' });
      if (r.ok) {
        setIsLiked(Boolean((await r.json()).liked));
      } else {
        setIsLiked((v) => !v);
        flash(
          r.status === 401
            ? 'Please sign in again to like songs'
            : r.status === 404
              ? "This song isn't in the Zema catalog, so it can't be liked"
              : "Couldn't save your like. Please try again."
        );
      }
    } catch {
      setIsLiked((v) => !v);
      flash("Couldn't reach Zema. Check your connection.");
    } finally {
      setLikeBusy(false);
    }
  };

  const flash = (msg: string) => {
    setShareMsg(msg);
    setTimeout(() => setShareMsg(null), 3500);
  };

  // Show download problems as a message, not just a red icon.
  const currentDownloadError = currentSong ? downloadErrors[currentSong.id] : undefined;
  useEffect(() => {
    if (currentDownloadError) flash(currentDownloadError);
  }, [currentDownloadError]);

  const share = async () => {
    if (!currentSong) return;
    const r = await shareLink({
      title: `${currentSong.title} — ${currentSong.artistName}`,
      text: `Listen to "${currentSong.title}" by ${currentSong.artistName} on Zema`,
      url: songPath(currentSong.id),
    });
    if (r === 'copied' || r === 'failed') {
      setShareMsg(r === 'copied' ? 'Link copied' : "Couldn't copy the link");
      setTimeout(() => setShareMsg(null), 2500);
    }
  };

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
  const isDownloading = downloadProgress[currentSong.id] !== undefined;
  const downloadError = downloadErrors[currentSong.id];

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
        {isCatalogSong && (
          <>
            <button
              onClick={toggleLike}
              disabled={likeBusy}
              aria-pressed={isLiked}
              className={`transition-colors cursor-pointer shrink-0 ${isLiked ? 'text-red-500' : 'text-[#bac9cd] hover:text-[#00ddfa]'}`}
              title={isLiked ? 'Remove from liked songs' : 'Like'}
              aria-label={isLiked ? 'Remove from liked songs' : 'Like'}
            >
              <Heart className="w-5 h-5" fill={isLiked ? 'currentColor' : 'none'} />
            </button>
            <button onClick={share} className="text-[#bac9cd] hover:text-[#00ddfa] cursor-pointer shrink-0" title="Share" aria-label="Share this song">
              <Share2 className="w-5 h-5" />
            </button>
            {signedIn && <AddToPlaylistButton songId={currentSong.id} onMessage={flash} />}
          </>
        )}
        {shareMsg && (
          <span role="status" className="text-[11px] text-[#00ddfa] whitespace-nowrap">
            {shareMsg}
          </span>
        )}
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
          {isCatalogSong && (
            <button
              onClick={() => {
                if (!signedIn) {
                  setShareMsg('Sign in to download songs');
                  setTimeout(() => setShareMsg(null), 2500);
                  return;
                }
                downloadSong(currentSong);
              }}
              disabled={isDownloaded || isDownloading}
              className="relative text-[#bac9cd] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
              title={isDownloaded ? 'Downloaded — plays without internet' : downloadError || 'Download to listen offline'}
              aria-label={isDownloaded ? 'Downloaded' : isDownloading ? `Downloading ${downloadProgress[currentSong.id]}%` : 'Download to listen offline'}
            >
              {isDownloaded ? (
                <Check className="w-5 h-5 text-green-400" />
              ) : isDownloading ? (
                <span className="text-[10px] font-bold text-[#00ddfa] tabular-nums">{downloadProgress[currentSong.id]}%</span>
              ) : (
                <Download className={`w-5 h-5 ${downloadError ? 'text-red-400' : ''}`} />
              )}
            </button>
          )}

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
