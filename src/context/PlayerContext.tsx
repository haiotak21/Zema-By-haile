import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Song, Lyrics, Bitrate, NetworkCondition, OfflineTrack } from '../types';
import { parseLRC } from '../utils/lrcParser';
import { generatePentatonicBuffer } from '../utils/audioSynthesizer';
import { saveOfflineTrack, getOfflineTracks, getOfflineTrack, deleteOfflineTrack } from '../utils/indexedDB';

interface PlayerContextType {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  isRepeat: boolean;
  bitrate: Bitrate;
  dataSaver: boolean;
  network: NetworkCondition;
  currentLyrics: Lyrics | null;
  activeLrcIndex: number;
  lyricOffset: number;
  queue: Song[];
  isLyricsOpen: boolean;
  offlineTracks: OfflineTrack[];
  downloadProgress: Record<string, number>; // songId -> percentage
  /** Last download error (shown to the user), keyed by song id. */
  downloadErrors: Record<string, string>;

  // Actions
  playSong: (song: Song, newQueue?: Song[]) => void;
  pauseSong: () => void;
  togglePlay: () => void;
  togglePlayPause: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setBitrate: (b: Bitrate) => void;
  setDataSaver: (ds: boolean) => void;
  setNetwork: (net: NetworkCondition) => void;
  setIsLyricsOpen: (open: boolean) => void;
  setLyricOffset: (offset: number) => void;
  downloadSong: (song: Song) => Promise<void>;
  removeDownload: (songId: string) => Promise<void>;
  refreshOfflineTracks: () => Promise<void>;
  fetchLyricsForSong: (songId: string) => Promise<void>;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(210);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [isRepeat, setIsRepeat] = useState<boolean>(false);

  const [bitrate, setBitrateState] = useState<Bitrate>('auto');
  const [dataSaver, setDataSaverState] = useState<boolean>(true);
  const [network, setNetworkState] = useState<NetworkCondition>('good');

  const [currentLyrics, setCurrentLyrics] = useState<Lyrics | null>(null);
  const [activeLrcIndex, setActiveLrcIndex] = useState<number>(-1);
  const [lyricOffset, setLyricOffset] = useState<number>(0);

  const [queue, setQueue] = useState<Song[]>([]);
  const [isLyricsOpen, setIsLyricsOpen] = useState<boolean>(false);

  const [offlineTracks, setOfflineTracks] = useState<OfflineTrack[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});
  const objectUrlRef = useRef<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio();
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const onEnded = () => {
      if (isRepeat) {
        audio.currentTime = 0;
        audio.play();
      } else {
        nextTrack();
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    refreshOfflineTracks();

    // Follow the real connection: with no internet only downloaded songs can play.
    const goOffline = () => setNetworkState('offline');
    const goOnline = () => setNetworkState((n) => (n === 'offline' ? 'good' : n));
    if (typeof navigator !== 'undefined' && navigator.onLine === false) goOffline();
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);

    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.pause();
    };
  }, []);

  const refreshOfflineTracks = async () => {
    try {
      const tracks = await getOfflineTracks();
      setOfflineTracks(tracks);
    } catch {
      // ignore
    }
  };

  // Sync active LRC line with current audio playback time (±200ms threshold)
  useEffect(() => {
    if (!currentLyrics || !currentLyrics.lrcLines || currentLyrics.lrcLines.length === 0) {
      setActiveLrcIndex(-1);
      return;
    }

    const adjustedTime = currentTime + lyricOffset;
    const lines = currentLyrics.lrcLines;

    let index = -1;
    for (let i = 0; i < lines.length; i++) {
      if (adjustedTime >= lines[i].time) {
        index = i;
      } else {
        break;
      }
    }
    setActiveLrcIndex(index);
  }, [currentTime, currentLyrics, lyricOffset]);

  // Handle Play Song
  const playSong = async (song: Song, newQueue?: Song[]) => {
    // A downloaded copy always wins: it plays instantly and uses no data.
    const downloaded = await getOfflineTrack(song.id).catch(() => undefined);
    if (!downloaded && network === 'offline') {
      alert("You're offline and this song isn't downloaded. Download songs while you're online to listen without internet.");
      return;
    }

    setCurrentSong(song);
    if (newQueue) setQueue(newQueue);

    // Private AI tracks and AI previews aren't catalog songs: no lyrics, play counts or stream lookup.
    const isCatalogSong = !song.id.startsWith('ai-');

    if (isCatalogSong) {
      if (downloaded && network === 'offline') {
        setCurrentLyrics(downloaded.lyrics ?? null);
      } else {
        fetchLyricsForSong(song.id);
        fetch(`/api/songs/${song.id}/play`, { method: 'POST' }).catch(() => {});
      }
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (downloaded && audioRef.current) {
      objectUrlRef.current = URL.createObjectURL(downloaded.audio);
      audioRef.current.src = objectUrlRef.current;
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      return;
    }

    // Fetch real streaming manifest & pre-signed URL from Express backend
    let audioUrl = song.fileUrls?.[bitrate !== 'auto' ? bitrate : '128k'] || song.fileUrls?.['128k'] || song.fileUrls?.['64k'] || song.fileUrls?.['32k'];

    if (isCatalogSong) try {
      const streamRes = await fetch(`/api/songs/${song.id}/stream?quality=${bitrate !== 'auto' ? bitrate : '128k'}`);
      if (streamRes.ok) {
        const streamData = await streamRes.json();
        if (streamData.streamUrl) {
          audioUrl = streamData.streamUrl;
        }
      }
    } catch (err) {
      console.warn('⚠️ Could not fetch stream manifest from backend, using default fileUrls:', err);
    }

    if (!audioUrl || audioUrl.includes('/api/audio/synthesize')) {
      audioUrl = generatePentatonicBuffer(song.scaleType || 'tizita', song.duration || 210);
    }

    if (audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.play().then(() => setIsPlaying(true)).catch((err) => {
        console.warn('Audio play error, falling back to synthesized pentatonic buffer:', err);
        if (audioRef.current) {
          const fallbackUrl = generatePentatonicBuffer(song.scaleType || 'tizita', song.duration || 210);
          audioRef.current.src = fallbackUrl;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
        }
      });
    }
  };

  const fetchLyricsForSong = async (songId: string) => {
    try {
      const res = await fetch(`/api/lyrics/${songId}`);
      if (res.ok) {
        const data: Lyrics = await res.json();
        if (!data.lrcLines || data.lrcLines.length === 0) {
          data.lrcLines = parseLRC(data.plainText);
        }
        setCurrentLyrics(data);
      } else {
        setCurrentLyrics(null);
      }
    } catch {
      // offline check
      const offline = offlineTracks.find((t) => t.song.id === songId);
      if (offline && offline.lyrics) {
        setCurrentLyrics(offline.lyrics);
      } else {
        setCurrentLyrics(null);
      }
    }
  };

  const pauseSong = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (!currentSong) return;
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }
  };

  const togglePlayPause = togglePlay;

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const setVolume = (vol: number) => {
    setVolumeState(vol);
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleShuffle = () => setIsShuffle(!isShuffle);
  const toggleRepeat = () => setIsRepeat(!isRepeat);

  const nextTrack = () => {
    if (queue.length === 0 || !currentSong) return;
    const currentIndex = queue.findIndex((s) => s.id === currentSong.id);
    let nextIndex = (currentIndex + 1) % queue.length;

    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    }

    playSong(queue[nextIndex]);
  };

  const prevTrack = () => {
    if (queue.length === 0 || !currentSong) return;
    const currentIndex = queue.findIndex((s) => s.id === currentSong.id);
    const prevIndex = (currentIndex - 1 + queue.length) % queue.length;
    playSong(queue[prevIndex]);
  };

  const setBitrate = (b: Bitrate) => setBitrateState(b);

  const setDataSaver = (ds: boolean) => {
    setDataSaverState(ds);
    if (ds) {
      setBitrateState('32k');
    } else {
      setBitrateState('auto');
    }
  };

  const setNetwork = (net: NetworkCondition) => {
    setNetworkState(net);
    if (net === 'slow') {
      setDataSaverState(true);
      setBitrateState('32k');
    }
  };

  /**
   * Downloads the real audio to the device. Uses a data-friendly quality (64 kbps, or 32 kbps with
   * Data Saver), shows real progress, and stores lyrics so they work offline too.
   */
  const downloadSong = async (song: Song) => {
    if (downloadProgress[song.id] !== undefined) return;
    const quality = dataSaver ? '32k' : '64k';
    const src = song.fileUrls?.[quality] || song.fileUrls?.['64k'] || song.fileUrls?.['32k'] || song.fileUrls?.['128k'];
    setDownloadErrors((e) => {
      const copy = { ...e };
      delete copy[song.id];
      return copy;
    });
    setDownloadProgress((prev) => ({ ...prev, [song.id]: 0 }));
    // Ask the browser not to clear downloads when the phone is low on space (best effort).
    navigator.storage?.persist?.().catch(() => {});
    try {
      if (!src) throw new Error('This song has no audio to download.');
      const res = await fetch(src);
      if (!res.ok) throw new Error(res.status === 403 ? "This song can't be downloaded yet." : `Download failed (${res.status}).`);
      const total = Number(res.headers.get('content-length')) || 0;
      let blob: Blob;
      if (res.body && total) {
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
          setDownloadProgress((prev) => ({ ...prev, [song.id]: Math.min(99, Math.round((received / total) * 100)) }));
        }
        blob = new Blob(chunks, { type: res.headers.get('content-type') || 'audio/mpeg' });
      } else {
        blob = await res.blob();
      }
      if (blob.size < 1000) throw new Error('The downloaded file was empty.');

      let lyrics: Lyrics | undefined;
      try {
        const lr = await fetch(`/api/lyrics/${encodeURIComponent(song.id)}`);
        if (lr.ok) {
          lyrics = await lr.json();
          if (lyrics && (!lyrics.lrcLines || lyrics.lrcLines.length === 0)) lyrics.lrcLines = parseLRC(lyrics.plainText);
        }
      } catch {
        // lyrics are optional
      }

      await saveOfflineTrack({ song, lyrics, audio: blob, sizeBytes: blob.size, quality, downloadedAt: Date.now() });
      await refreshOfflineTracks();
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'QuotaExceededError'
          ? 'Your phone is out of storage for downloads. Delete some downloads and try again.'
          : err instanceof Error
            ? err.message
            : 'Download failed.';
      setDownloadErrors((e) => ({ ...e, [song.id]: msg }));
    } finally {
      setDownloadProgress((prev) => {
        const copy = { ...prev };
        delete copy[song.id];
        return copy;
      });
    }
  };

  const removeDownload = async (songId: string) => {
    await deleteOfflineTrack(songId);
    await refreshOfflineTracks();
  };

  return (
    <PlayerContext.Provider
      value={{
        currentSong,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        isShuffle,
        isRepeat,
        bitrate,
        dataSaver,
        network,
        currentLyrics,
        activeLrcIndex,
        lyricOffset,
        queue,
        isLyricsOpen,
        offlineTracks,
        downloadErrors,
        downloadProgress,

        playSong,
        pauseSong,
        togglePlay,
        togglePlayPause,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        toggleRepeat,
        nextTrack,
        prevTrack,
        setBitrate,
        setDataSaver,
        setNetwork,
        setIsLyricsOpen,
        setLyricOffset,
        downloadSong,
        removeDownload,
        refreshOfflineTracks,
        fetchLyricsForSong,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used within PlayerProvider');
  return context;
};
