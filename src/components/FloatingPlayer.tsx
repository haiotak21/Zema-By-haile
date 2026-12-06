import React, { useState, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, VolumeX, Heart, MessageSquare, Download, ListMusic, Maximize2, Check, X, Share2, ChevronDown, RotateCcw, RotateCw } from 'lucide-react';
import { usePlayer, isEpisode } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { shareLink } from '../lib/share';
import { AddToPlaylistButton } from './AddToPlaylist';
import { QueuePanel } from './QueuePanel';
import { SleepTimerButton } from './SleepTimerButton';
import { FullScreenLyrics } from './FullScreenLyrics';
import { albumPath, artistPath, goTo, isAlbum, songPath, podcastPath } from '../lib/useUrlTab';
import { tr } from '../utils/tr';
import { formatTime } from '../utils/lrcParser';
import { emitLibraryChange, useLibraryChanges } from '../lib/libraryEvents';

interface FloatingPlayerProps {
  openLyrics: () => void;
  /** The phone menu bar is on screen: sit above it. */
  aboveNav?: boolean;
}

export const FloatingPlayer: React.FC<FloatingPlayerProps> = ({ openLyrics, aboveNav = false }) => {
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
    playError,
    playbackRate,
    setPlaybackRate,
    skipBy,
  } = usePlayer();
  const [showQueue, setShowQueue] = useState(false);
  const [full, setFull] = useState(false);
  // Full screen only: lyrics next to the player (on phones, in place of the cover).
  const [fullLyrics, setFullLyrics] = useState(false);

  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const [isLiked, setIsLiked] = useState(false);
  // A like or unlike somewhere else (Library, Search) shows on the player's heart straight away.
  useLibraryChanges((c) => c.kind === 'like' && c.songId === currentSong?.id && setIsLiked(c.liked));
  const [likeBusy, setLikeBusy] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  // AI previews and private AI tracks aren't catalog songs: they can't be liked or shared.
  const episode = isEpisode(currentSong);
  const isCatalogSong = Boolean(currentSong && !currentSong.id.startsWith('ai-') && !episode);
  const showFullLyrics = fullLyrics && !episode;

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
      setShareMsg(tr('Sign in to like songs'));
      setTimeout(() => setShareMsg(null), 2500);
      return;
    }
    setLikeBusy(true);
    setIsLiked((v) => !v); // feels instant; corrected by the server's answer
    try {
      const r = await fetch(`/api/songs/${encodeURIComponent(currentSong.id)}/like`, { method: 'POST' });
      if (r.ok) {
        const liked = Boolean((await r.json()).liked);
        setIsLiked(liked);
        emitLibraryChange({ kind: 'like', songId: currentSong.id, liked });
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
      flash(tr("Couldn't reach Zema. Check your connection."));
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
  useEffect(() => {
    if (playError) flash(tr(playError));
  }, [playError]);

  const share = async () => {
    if (!currentSong) return;
    const r = episode
      ? await shareLink({ title: currentSong.artistName, text: `Listen to "${currentSong.title}" from ${currentSong.artistName} on Zema`, url: podcastPath(currentSong.artistId) })
      : await shareLink({
      title: `${currentSong.title} — ${currentSong.artistName}`,
      text: `Listen to "${currentSong.title}" by ${currentSong.artistName} on Zema`,
      url: songPath(currentSong.id),
    });
    if (r === 'copied' || r === 'failed') {
      setShareMsg(tr(r === 'copied' ? 'Link copied' : "Couldn't copy the link"));
      setTimeout(() => setShareMsg(null), 2500);
    }
  };

  useEffect(() => {
    if (currentSong && isPlaying) setIsDismissed(false);
  }, [currentSong?.id, isPlaying]);

  if (!currentSong || isDismissed) return null;

  const isDownloaded = offlineTracks.some((t) => t.song.id === currentSong.id);
  const progress = downloadProgress[currentSong.id];
  const isDownloading = progress !== undefined;
  const pct = `${Math.min(100, (currentTime / (duration || 210)) * 100).toFixed(1)}%`;
  const icon = 'text-[#bac9cd] hover:text-white transition-colors cursor-pointer shrink-0';

  const open = (path: string) => {
    setFull(false);
    goTo(path);
  };

  const likeButton = (size = 'w-5 h-5') =>
    isCatalogSong && (
      <button type="button" onClick={toggleLike} disabled={likeBusy} aria-pressed={isLiked} className={`cursor-pointer shrink-0 ${isLiked ? 'text-red-500' : 'text-[#bac9cd] hover:text-[#00ddfa]'}`} title={tr(isLiked ? 'Remove from liked songs' : 'Like')} aria-label={tr(isLiked ? 'Remove from liked songs' : 'Like')}>
        <Heart className={size} fill={isLiked ? 'currentColor' : 'none'} />
      </button>
    );
  const shareButton = (isCatalogSong || episode) && (
    <button type="button" onClick={share} className={icon} title={tr('Share')} aria-label={tr('Share this song')}>
      <Share2 className="w-5 h-5" />
    </button>
  );
  const downloadButton = isCatalogSong && (
    <button
      type="button"
      onClick={() => (signedIn ? downloadSong(currentSong) : flash(tr('Sign in to download songs')))}
      disabled={isDownloaded || isDownloading}
      className={`${icon} disabled:opacity-60`}
      title={tr(isDownloaded ? 'Downloaded — plays without internet' : 'Download to listen offline')}
      aria-label={isDownloading ? `${progress}%` : tr(isDownloaded ? 'Downloaded' : 'Download to listen offline')}
    >
      {isDownloaded ? (
        <Check className="w-5 h-5 text-green-400" />
      ) : isDownloading ? (
        <span className="text-[10px] font-bold text-[#00ddfa] tabular-nums">{progress}%</span>
      ) : (
        <Download className={`w-5 h-5 ${downloadErrors[currentSong.id] ? 'text-red-400' : ''}`} />
      )}
    </button>
  );
  const lyricsButton = !episode && (
    <button type="button" onClick={() => (setFull(false), openLyrics())} className={icon} title={tr('Lyrics')} aria-label={tr('Lyrics')}>
      <MessageSquare className="w-5 h-5" />
    </button>
  );
  // In the full-screen player the lyrics open right there, beside the song.
  const fullLyricsButton = !episode && (
    <button
      type="button"
      onClick={() => setFullLyrics((v) => !v)}
      aria-pressed={fullLyrics}
      className={`cursor-pointer shrink-0 transition-colors ${fullLyrics ? 'text-[#00ddfa]' : 'text-[#bac9cd] hover:text-white'}`}
      title={tr(fullLyrics ? 'Hide lyrics' : 'Lyrics')}
      aria-label={tr(fullLyrics ? 'Hide lyrics' : 'Lyrics')}
    >
      <MessageSquare className="w-5 h-5" fill={fullLyrics ? 'currentColor' : 'none'} />
    </button>
  );
  const queueButton = (
    <button type="button" onClick={() => setShowQueue(true)} className={icon} title={tr('Queue')} aria-label={tr('Queue')}>
      <ListMusic className="w-5 h-5" />
    </button>
  );
  const playButton = (cls: string, ic: string) => (
    <button type="button" onClick={togglePlay} className={`${cls} bg-[#00ddfa] hover:bg-[#00daf6] text-black flex items-center justify-center cursor-pointer shrink-0`} title={tr(isPlaying ? 'Pause' : 'Play')} aria-label={tr(isPlaying ? 'Pause' : 'Play')}>
      {isPlaying ? <Pause className={`${ic} fill-black`} /> : <Play className={`${ic} fill-black ml-0.5`} />}
    </button>
  );
  // Podcast episodes: 15-second skips instead of shuffle and repeat, plus a speed button.
  const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
  const speedButton = episode && (
    <button
      type="button"
      onClick={() => setPlaybackRate(SPEEDS[(SPEEDS.indexOf(playbackRate) + 1) % SPEEDS.length] ?? 1)}
      className="text-xs font-bold text-[#bac9cd] hover:text-white border border-white/20 rounded-full px-2 py-0.5 cursor-pointer tabular-nums shrink-0"
      title={tr('Playback speed')}
      aria-label={`${tr('Playback speed')}: ${playbackRate}×`}
    >
      {playbackRate}×
    </button>
  );
  const skipButton = (sec: number, big: boolean) => (
    <button type="button" onClick={() => skipBy(sec)} className={`${icon} relative`} title={tr(sec < 0 ? 'Back 15 seconds' : 'Forward 15 seconds')} aria-label={tr(sec < 0 ? 'Back 15 seconds' : 'Forward 15 seconds')}>
      {sec < 0 ? <RotateCcw className={big ? 'w-7 h-7' : 'w-5 h-5'} /> : <RotateCw className={big ? 'w-7 h-7' : 'w-5 h-5'} />}
      <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold">15</span>
    </button>
  );
  const transport = (big: boolean) => episode ? (
    <div className={`flex items-center ${big ? 'justify-between w-full' : 'gap-6'}`}>
      {skipButton(-15, big)}
      <button type="button" onClick={prevTrack} className={icon} title={tr('Previous')} aria-label={tr('Previous')}>
        <SkipBack className={big ? 'w-8 h-8' : 'w-5 h-5'} />
      </button>
      {playButton(big ? 'w-16 h-16 rounded-full' : 'w-14 h-10 rounded-xl', big ? 'w-7 h-7' : 'w-5 h-5')}
      <button type="button" onClick={nextTrack} className={icon} title={tr('Next')} aria-label={tr('Next')}>
        <SkipForward className={big ? 'w-8 h-8' : 'w-5 h-5'} />
      </button>
      {skipButton(15, big)}
    </div>
  ) : (
    <div className={`flex items-center ${big ? 'justify-between w-full' : 'gap-6'}`}>
      <button type="button" onClick={toggleShuffle} aria-pressed={isShuffle} className={`cursor-pointer ${isShuffle ? 'text-[#00ddfa]' : 'text-[#bac9cd] hover:text-white'}`} title={tr('Shuffle')} aria-label={tr('Shuffle')}>
        <Shuffle className={big ? 'w-5 h-5' : 'w-4 h-4'} />
      </button>
      <button type="button" onClick={prevTrack} className={icon} title={tr('Previous')} aria-label={tr('Previous')}>
        <SkipBack className={big ? 'w-8 h-8' : 'w-5 h-5'} />
      </button>
      {playButton(big ? 'w-16 h-16 rounded-full' : 'w-14 h-10 rounded-xl', big ? 'w-7 h-7' : 'w-5 h-5')}
      <button type="button" onClick={nextTrack} className={icon} title={tr('Next')} aria-label={tr('Next')}>
        <SkipForward className={big ? 'w-8 h-8' : 'w-5 h-5'} />
      </button>
      <button type="button" onClick={toggleRepeat} aria-pressed={isRepeat} className={`cursor-pointer ${isRepeat ? 'text-[#00ddfa]' : 'text-[#bac9cd] hover:text-white'}`} title={tr('Repeat')} aria-label={tr('Repeat')}>
        <Repeat className={big ? 'w-5 h-5' : 'w-4 h-4'} />
      </button>
    </div>
  );
  const timeline = (
    <div className="w-full flex items-center gap-3">
      <span className="text-[11px] text-[#bac9cd] font-mono">{formatTime(currentTime)}</span>
      <div className="flex-grow h-1.5 bg-white/10 rounded-full relative">
        <input type="range" aria-label={tr('Position in the song')} min={0} max={duration || 210} value={currentTime} onChange={(e) => seek(Number(e.target.value))} className="absolute -inset-y-3 inset-x-0 w-full opacity-0 z-10 cursor-pointer" />
        <div className="absolute left-0 top-0 h-full bg-[#00ddfa] rounded-full" style={{ width: pct }} />
      </div>
      <span className="text-[11px] text-[#bac9cd] font-mono">{formatTime(duration)}</span>
    </div>
  );
  const message = shareMsg && (
    <p role="status" className={`fixed left-1/2 -translate-x-1/2 z-[90] bg-[#2a2a2c] border border-white/10 text-[#00ddfa] text-xs rounded-full px-4 py-2 shadow-xl max-w-[90vw] ${aboveNav ? 'bottom-40 md:bottom-28' : 'bottom-28'}`}>
      {shareMsg}
    </p>
  );

  return (
    <>
      {message}
      {showQueue && <QueuePanel onClose={() => setShowQueue(false)} />}

      {/* Full-screen player */}
      {full && (
        <div role="dialog" aria-label={tr('Now playing')} className="fixed inset-0 z-[60] isolate bg-[#0b0b0b] flex flex-col px-6 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-y-auto">
          {/* Background: the song's own cover, hugely blurred, so every song gets its own colours. */}
          <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
            <img src={currentSong.coverUrl} alt="" className="absolute inset-0 w-full h-full object-cover scale-150 blur-[90px] saturate-150 opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/45 to-black/70" />
          </div>
          <div className="flex items-center justify-between h-12 shrink-0">
            <button type="button" onClick={() => setFull(false)} aria-label={tr('Close')} className={icon}><ChevronDown className="w-7 h-7" /></button>
            <p className="text-xs text-[#bac9cd]">{tr('Now playing')}</p>
            {shareButton || <span className="w-5" />}
          </div>
          <div className={`flex-1 min-h-0 w-full mx-auto py-4 flex flex-col ${showFullLyrics ? 'md:flex-row md:items-center gap-4 md:gap-16 max-w-6xl' : 'max-w-md'}`}>
          {showFullLyrics && (
            <section aria-label={tr('Lyrics')} className="order-first md:order-last flex-1 min-h-[28dvh] md:min-h-0 h-[40dvh] md:h-[78dvh] min-w-0">
              <FullScreenLyrics />
            </section>
          )}
          <div className={`flex flex-col justify-center gap-6 w-full ${showFullLyrics ? 'md:w-[26rem] shrink-0' : 'flex-1'}`}>
            {/* The cover grows when the song plays and shrinks back when it pauses (like Apple Music). */}
            <img
              src={currentSong.coverUrl}
              alt=""
              className={`w-full max-h-[46dvh] aspect-square object-cover rounded-2xl mx-auto transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
                isPlaying ? 'scale-100 shadow-[0_25px_60px_rgba(0,0,0,0.6)]' : 'scale-[0.82] shadow-xl'
              } ${showFullLyrics ? 'hidden md:block' : ''}`}
            />
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-white truncate">{currentSong.title}</h2>
                {isCatalogSong ? (
                  <p className="text-sm text-[#bac9cd] truncate">
                    <button type="button" onClick={() => open(artistPath(currentSong.artistId))} className="hover:underline cursor-pointer">{currentSong.artistName}</button>
                    {isAlbum(currentSong.albumTitle) && (
                      <>
                        {' · '}
                        <button type="button" onClick={() => open(albumPath(currentSong.id))} className="hover:underline cursor-pointer">{currentSong.albumTitle}</button>
                      </>
                    )}
                  </p>
                ) : episode ? (
                  <p className="text-sm text-[#bac9cd] truncate">
                    <button type="button" onClick={() => open(podcastPath(currentSong.artistId))} className="hover:underline cursor-pointer">{currentSong.artistName}</button>
                  </p>
                ) : (
                  <p className="text-sm text-[#bac9cd] truncate">{currentSong.artistName}</p>
                )}
              </div>
              {likeButton('w-7 h-7')}
            </div>
            {timeline}
            {transport(true)}
            <div className="flex items-center justify-around pt-2">
              {speedButton}
              {fullLyricsButton}
              {queueButton}
              {signedIn && isCatalogSong && <AddToPlaylistButton songId={currentSong.id} onMessage={flash} />}
              {downloadButton}
              <SleepTimerButton />
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Phone: small bar */}
      <div className={`md:hidden fixed inset-x-0 z-50 bg-[#151517] border-t border-white/10 select-none ${aboveNav ? 'bottom-[calc(4rem+env(safe-area-inset-bottom))]' : 'bottom-0 pb-[env(safe-area-inset-bottom)]'}`}>
        <div className="h-0.5 bg-white/10"><div className="h-full bg-[#00ddfa]" style={{ width: pct }} /></div>
        <div className="flex items-center gap-3 px-3 h-16">
          <button type="button" onClick={() => setFull(true)} aria-label={tr('Open player')} className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer">
            <img src={currentSong.coverUrl} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-[#e5e1e4] truncate">{currentSong.title}</span>
              <span className="block text-xs text-[#bac9cd] truncate">{currentSong.artistName}</span>
            </span>
          </button>
          {likeButton()}
          {playButton('w-10 h-10 rounded-full', 'w-5 h-5')}
          <button type="button" onClick={nextTrack} className={icon} aria-label={tr('Next')}><SkipForward className="w-5 h-5" /></button>
          <button type="button" onClick={() => (pauseSong(), setIsDismissed(true))} className={icon} aria-label={tr('Close player')}><X className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Computer / tablet: full bar */}
      <footer className="hidden md:flex fixed bottom-0 left-0 w-full justify-between items-center px-6 py-3 bg-[#0b0b0b]/95 backdrop-blur-2xl z-50 h-24 border-t border-white/10 shadow-2xl select-none">
        <div className="flex items-center gap-4 w-1/4 min-w-0">
          <img src={currentSong.coverUrl} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/10" referrerPolicy="no-referrer" />
          <div className="min-w-0">
            <h5 className="font-bold text-sm text-[#e5e1e4] truncate">
              {currentSong.title}
              {currentSong.amharicTitle && !currentSong.title.includes(currentSong.amharicTitle) && <span className="text-[#00ddfa] text-xs font-normal"> ({currentSong.amharicTitle})</span>}
            </h5>
            <p className="text-[#bac9cd] text-xs truncate mt-0.5">{currentSong.artistName}</p>
          </div>
          {likeButton()}
          {shareButton}
          {signedIn && isCatalogSong && <AddToPlaylistButton songId={currentSong.id} onMessage={flash} />}
        </div>
        <div className="flex flex-col items-center gap-3 w-2/4 px-4">
          {transport(false)}
          <div className="w-full max-w-lg">{timeline}</div>
        </div>
        <div className="flex items-center justify-end gap-3.5 w-1/4">
          {speedButton}
          {lyricsButton}
          {downloadButton}
          {queueButton}
          <SleepTimerButton />
          <div className="hidden lg:flex items-center gap-2 group">
            <button type="button" onClick={toggleMute} aria-label={tr(isMuted ? 'Unmute' : 'Mute')} className={icon}>
              {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <div className="w-20 h-1 bg-white/10 rounded-full relative">
              <input type="range" aria-label={tr('Volume')} min={0} max={1} step={0.01} value={isMuted ? 0 : volume} onChange={(e) => setVolume(Number(e.target.value))} className="absolute -inset-y-2 inset-x-0 w-full opacity-0 z-10 cursor-pointer" />
              <div className="h-full bg-[#bac9cd] group-hover:bg-[#00ddfa] rounded-full" style={{ width: `${(isMuted ? 0 : volume) * 100}%` }} />
            </div>
          </div>
          <button type="button" onClick={() => setFull(true)} className={icon} title={tr('Full screen')} aria-label={tr('Full screen')}><Maximize2 className="w-5 h-5" /></button>
          <button type="button" onClick={() => (pauseSong(), setIsDismissed(true))} className={icon} title={tr('Close player')} aria-label={tr('Close player')}><X className="w-5 h-5 text-red-400" /></button>
        </div>
      </footer>
    </>
  );
};
