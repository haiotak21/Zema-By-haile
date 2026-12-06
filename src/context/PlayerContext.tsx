import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Song, Lyrics, Bitrate, NetworkCondition, OfflineTrack } from '../types';
import { parseLRC } from '../utils/lrcParser';
import { generatePentatonicBuffer } from '../utils/audioSynthesizer';
import { useAuth } from './AuthContext';
import { QUALITY_LADDER, bestFileFor, type StreamQuality } from '../lib/quality';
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
  autoPlayNext: boolean;
  setAutoPlayNext: (on: boolean) => void;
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
  /** The quality being asked for right now ('32k' … '320k'); older songs without it play their best file. */
  effectiveQuality: StreamQuality;
  /** Quality used for downloads (Data Saver forces 32k). Remembered on this device. */
  downloadQuality: DownloadQuality;
  setDownloadQuality: (q: DownloadQuality) => void;

  /** Why the current song couldn't play (shown to the user), or null. */
  playError: string | null;
  /** Sleep timer: when music stops (ms since 1970), 'song' = after this song, null = off. */
  sleepAt: number | 'song' | null;
  setSleepTimer: (v: { minutes: number } | 'song' | null) => void;

  // Queue
  playNext: (song: Song) => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (songId: string) => void;
  moveInQueue: (songId: string, by: -1 | 1) => void;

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
  /** Playback speed for podcast episodes (songs always play at 1×). Remembered on this device. */
  playbackRate: number;
  setPlaybackRate: (rate: number) => void;
  /** Jump forward or back by some seconds (podcast ±15 s buttons). */
  skipBy: (seconds: number) => void;
}

/** Podcast episodes are played as "songs" with this id prefix. */
export const isEpisode = (s: Pick<Song, 'id'> | null | undefined) => Boolean(s?.id.startsWith('ep-'));
const episodeId = (s: Pick<Song, 'id'>) => s.id.slice(3);
/** Where each episode was left off, on this device (episode id → seconds). */
const EP_POS_KEY = 'zema_episode_positions';
const readPositions = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(EP_POS_KEY) || '{}');
  } catch {
    return {};
  }
};
export function episodePosition(id: string): number {
  return readPositions()[id] || 0;
}
function saveEpisodePosition(id: string, seconds: number | null) {
  const all = readPositions();
  if (seconds === null) delete all[id];
  else all[id] = Math.floor(seconds);
  // Keep the 200 most recent.
  const entries = Object.entries(all).slice(-200);
  localStorage.setItem(EP_POS_KEY, JSON.stringify(Object.fromEntries(entries)));
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

type DownloadQuality = '32k' | '64k' | '128k' | '192k' | '320k';
const LADDER: StreamQuality[] = [...QUALITY_LADDER];

interface NetInfo {
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
  saveData?: boolean;
  addEventListener?: (t: 'change', l: () => void) => void;
  removeEventListener?: (t: 'change', l: () => void) => void;
}
const netInfo = (): NetInfo | undefined => (navigator as Navigator & { connection?: NetInfo }).connection;

/** Quality for 'auto', from the real connection (Android/Chrome report it; elsewhere assume good). */
function autoQuality(): StreamQuality {
  const c = netInfo();
  if (c?.saveData || c?.effectiveType === 'slow-2g' || c?.effectiveType === '2g') return '32k';
  if (c?.effectiveType === '3g') return '64k';
  // Wi-Fi / 4G (or unknown): the best quality. Playback steps down by itself if it keeps stopping to load.
  return '320k';
}
const connectionState = (): NetworkCondition => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  const c = netInfo();
  return c?.saveData || c?.effectiveType === 'slow-2g' || c?.effectiveType === '2g' || c?.effectiveType === '3g' ? 'slow' : 'good';
};

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(210);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [isRepeat, setIsRepeat] = useState<boolean>(false);
  // Play the next song in the queue when one ends (remembered on this device).
  const { user, updateSettings } = useAuth();
  /** Signed-in people keep their playback choices on every device. */
  const saveToAccount = (s: Parameters<typeof updateSettings>[0]) => {
    if (user && user.role !== 'guest') updateSettings(s);
  };
  const [autoPlayNext, setAutoPlayNextState] = useState<boolean>(() => localStorage.getItem('zema_autoplay') !== '0');
  const setAutoPlayNext = (on: boolean) => {
    setAutoPlayNextState(on);
    localStorage.setItem('zema_autoplay', on ? '1' : '0');
    saveToAccount({ autoPlayNext: on });
  };
  const endedRef = useRef<() => void>(() => {});
  const [playError, setPlayError] = useState<string | null>(null);
  // Each playSong call gets a number; a slow answer for a song that was already skipped is ignored.
  const playRequest = useRef(0);
  /** Where to report a play as soon as sound really starts (not when it was only chosen). */
  const pendingPlayCount = useRef<string | null>(null);
  const [playbackRate, setPlaybackRateState] = useState<number>(() => Number(localStorage.getItem('zema_podcast_speed')) || 1);
  const playbackRateRef = useRef(playbackRate);
  const currentSongRef = useRef<Song | null>(null);
  currentSongRef.current = currentSong;
  const [sleepAt, setSleepAt] = useState<number | 'song' | null>(null);
  const setSleepTimer = (v: { minutes: number } | 'song' | null) => setSleepAt(v !== null && typeof v === 'object' ? Date.now() + v.minutes * 60_000 : (v as 'song' | null));

  // Playback choices are remembered on this device, and for signed-in people also in their account
  // (the account wins when it loads). Data Saver is on until someone turns it off.
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem('zema_playback') || '{}') as { bitrate?: Bitrate; dataSaver?: boolean };
    } catch {
      return {};
    }
  })();
  const [bitrate, setBitrateState] = useState<Bitrate>(saved.bitrate ?? 'auto');
  const [dataSaver, setDataSaverState] = useState<boolean>(saved.dataSaver ?? false);
  useEffect(() => {
    localStorage.setItem('zema_playback', JSON.stringify({ bitrate, dataSaver }));
  }, [bitrate, dataSaver]);
  const accountSettings = user && user.role !== 'guest' ? user.settings : undefined;
  useEffect(() => {
    if (!accountSettings) return;
    if (typeof accountSettings.dataSaver === 'boolean') setDataSaverState(accountSettings.dataSaver);
    if (accountSettings.preferredQuality) setBitrateState(accountSettings.preferredQuality);
    if (typeof accountSettings.autoPlayNext === 'boolean') setAutoPlayNextState(accountSettings.autoPlayNext);
    // Only when a different account signs in or its saved values change, never on every render.
  }, [user?.id, accountSettings?.dataSaver, accountSettings?.preferredQuality, accountSettings?.autoPlayNext]);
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
  // Automatic quality: steps down a level when playback keeps stopping to buffer.
  const [stepDown, setStepDown] = useState(0);
  const stallTimesRef = useRef<number[]>([]);
  const [netTick, setNetTick] = useState(0); // re-render when the connection changes
  const [downloadQuality, setDownloadQualityState] = useState<DownloadQuality>(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('zema_download_quality') : null;
    return (QUALITY_LADDER as readonly string[]).includes(saved || '') ? (saved as DownloadQuality) : '320k';
  });
  const setDownloadQuality = (q: DownloadQuality) => {
    setDownloadQualityState(q);
    localStorage.setItem('zema_download_quality', q);
  };

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio();
    audio.volume = volume;
    audioRef.current = audio;

    let lastSaved = 0;
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      // Remember where a podcast episode was left off (every 5 seconds of listening).
      const song = currentSongRef.current;
      if (song && isEpisode(song) && Math.abs(audio.currentTime - lastSaved) >= 5 && !audio.src.startsWith('data:')) {
        lastSaved = audio.currentTime;
        const nearEnd = audio.duration && audio.duration - audio.currentTime < 30;
        saveEpisodePosition(episodeId(song), nearEnd || audio.currentTime < 10 ? null : audio.currentTime);
      }
    };

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    // Calls the latest handler (this listener is registered once, so it must not capture old state).
    const onEnded = () => {
      if (audio.src.startsWith('data:audio/wav;base64,UklGRiQAAAB')) return; // the silent unlock clip
      // The clip's "ended" can arrive late: after its src was removed, or after a real song was loaded.
      if (!audio.ended || !audio.getAttribute('src')) return;
      endedRef.current();
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    const onPlaying = () => {
      const url = pendingPlayCount.current;
      if (!url || audio.src.startsWith('data:')) return;
      pendingPlayCount.current = null;
      fetch(url, { method: 'POST' }).catch(() => {});
    };
    audio.addEventListener('playing', onPlaying);

    // iPhone/iPad Safari only lets sound start right after a tap. Songs start after a short network
    // request, which can exceed that window, so on the first tap we play a silent clip once: from then
    // on this audio element is allowed to play.
    const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    const unlock = () => {
      document.removeEventListener('touchend', unlock);
      document.removeEventListener('pointerdown', unlock);
      if (audio.src) return; // something is already playing
      audio.src = SILENT_WAV;
      // Only pause the clip itself, never a song that was chosen meanwhile.
      audio.play().then(() => audio.src === SILENT_WAV && audio.pause()).catch(() => {}).finally(() => {
        if (audio.src === SILENT_WAV) audio.removeAttribute('src');
      });
    };
    document.addEventListener('touchend', unlock, { once: true });
    document.addEventListener('pointerdown', unlock, { once: true });

    refreshOfflineTracks();

    // Follow the real connection: offline → only downloads play; slow → lower quality in 'auto'.
    const onNetChange = () => {
      setNetworkState(connectionState());
      setStepDown(0); // conditions changed: try the normal quality again
      setNetTick((t) => t + 1);
    };
    onNetChange();
    window.addEventListener('offline', onNetChange);
    window.addEventListener('online', onNetChange);
    netInfo()?.addEventListener?.('change', onNetChange);

    return () => {
      document.removeEventListener('touchend', unlock);
      document.removeEventListener('pointerdown', unlock);
      window.removeEventListener('offline', onNetChange);
      window.removeEventListener('online', onNetChange);
      netInfo()?.removeEventListener?.('change', onNetChange);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('playing', onPlaying);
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

  /** What to stream: the user's fixed choice, Data Saver, or automatic from the connection (minus step-downs). */
  const pickQuality = (level = stepDown): StreamQuality => {
    if (dataSaver) return '32k';
    if (bitrate !== 'auto') return bitrate === '96k' ? '64k' : (bitrate as StreamQuality);
    const base = LADDER.indexOf(autoQuality());
    return LADDER[Math.max(0, base - level)];
  };
  void netTick;
  const effectiveQuality = pickQuality();

  /** Loads the stream URL for a quality (presigned R2 URL when available). */
  const streamUrlFor = async (song: Song, quality: StreamQuality): Promise<string | undefined> => {
    let url = bestFileFor(song.fileUrls, quality);
    try {
      const r = await fetch(
        isEpisode(song) ? `/api/podcasts/episodes/${episodeId(song)}/stream?quality=${quality}` : `/api/songs/${song.id}/stream?quality=${quality}`
      );
      if (r.ok) {
        const d = await r.json();
        if (d.streamUrl) url = d.streamUrl;
      }
    } catch {
      // keep the file URL
    }
    return url;
  };

  // Buffering protection: if a streamed song stops to load twice within 30 s (in 'auto'), drop one
  // quality level and continue from the same second.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong || currentSong.id.startsWith('ai-')) return;
    const onWaiting = async () => {
      if (bitrate !== 'auto' || dataSaver || audio.src.startsWith('blob:')) return;
      const now = Date.now();
      stallTimesRef.current = [...stallTimesRef.current.filter((t) => now - t < 30_000), now];
      if (stallTimesRef.current.length < 2) return;
      const current = pickQuality();
      if (current === '32k') return;
      stallTimesRef.current = [];
      const next = stepDown + 1;
      setStepDown(next);
      const url = await streamUrlFor(currentSong, pickQuality(next));
      if (!url || audio.src === url) return;
      const at = audio.currentTime;
      const wasPlaying = !audio.paused;
      audio.src = url;
      audio.addEventListener('loadedmetadata', () => (audio.currentTime = at), { once: true });
      if (wasPlaying) audio.play().catch(() => {});
    };
    audio.addEventListener('waiting', onWaiting);
    return () => audio.removeEventListener('waiting', onWaiting);
  }, [currentSong?.id, bitrate, dataSaver, stepDown, netTick]);

  // Handle Play Song
  const playSong = async (song: Song, newQueue?: Song[]) => {
    const request = ++playRequest.current;
    setPlayError(null);
    // A downloaded copy always wins: it plays instantly and uses no data.
    const downloaded = await getOfflineTrack(song.id).catch(() => undefined);
    if (!downloaded && network === 'offline') {
      alert("You're offline and this song isn't downloaded. Download songs while you're online to listen without internet.");
      return;
    }

    if (request !== playRequest.current) return;

    setCurrentSong(song);
    if (newQueue) setQueue(newQueue);

    // Private AI tracks and AI previews aren't catalog songs: no lyrics, play counts or stream lookup.
    const episode = isEpisode(song);
    const isCatalogSong = !song.id.startsWith('ai-') && !episode;

    if (isCatalogSong) {
      if (downloaded && network === 'offline') {
        setCurrentLyrics(downloaded.lyrics ?? null);
      } else {
        fetchLyricsForSong(song.id);
        pendingPlayCount.current = `/api/songs/${song.id}/play`; // counted when sound actually starts (see the 'playing' listener)
      }
    } else if (episode) {
      setCurrentLyrics(null);
      pendingPlayCount.current = `/api/podcasts/episodes/${episodeId(song)}/play`;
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

    // Stream at the quality that suits the connection (see pickQuality).
    stallTimesRef.current = [];
    const quality = pickQuality();
    let audioUrl = isCatalogSong || episode
      ? await streamUrlFor(song, quality)
      : bestFileFor(song.fileUrls, '320k');

    if (request !== playRequest.current) return;

    if (episode && !audioUrl) {
      setPlayError("This episode couldn't be played. Check your connection and try again.");
      return;
    }
    // Only the demo songs have no recording; they get a generated tune. A real song never does.
    if (!episode && (!audioUrl || audioUrl.includes('/api/audio/synthesize'))) {
      audioUrl = generatePentatonicBuffer(song.scaleType || 'tizita', song.duration || 210);
    }

    if (audioRef.current) {
      const audio = audioRef.current;
      audio.src = audioUrl!;
      // Episodes play at the chosen speed and pick up where they were left off; songs always at 1×.
      const rate = episode ? playbackRateRef.current : 1;
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
      const resumeAt = episode ? episodePosition(episodeId(song)) : 0;
      if (resumeAt > 0) audio.addEventListener('loadedmetadata', () => (audio.currentTime = resumeAt), { once: true });
      audioRef.current.play().then(() => setIsPlaying(true)).catch((err: DOMException) => {
        if (request !== playRequest.current || err?.name === 'AbortError') return; // another song was chosen
        setIsPlaying(false);
        // NotAllowedError: the browser wants a tap first, so the play button is simply shown.
        if (err?.name !== 'NotAllowedError') setPlayError("This song couldn't be played. Check your connection and try again.");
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

  const skipBy = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const end = Number.isFinite(audio.duration) ? audio.duration : Infinity;
    seek(Math.max(0, Math.min(end - 1, audio.currentTime + seconds)));
  };

  const setPlaybackRate = (rate: number) => {
    const r = Math.min(Math.max(rate, 0.5), 2.5);
    playbackRateRef.current = r;
    setPlaybackRateState(r);
    localStorage.setItem('zema_podcast_speed', String(r));
    if (audioRef.current && isEpisode(currentSongRef.current)) {
      audioRef.current.defaultPlaybackRate = r;
      audioRef.current.playbackRate = r;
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

  endedRef.current = () => {
    const audio = audioRef.current;
    if (currentSong && isEpisode(currentSong)) saveEpisodePosition(episodeId(currentSong), null); // finished
    if (sleepAt === 'song') {
      setSleepAt(null);
      setIsPlaying(false);
      return;
    }
    if (isRepeat && audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    const atEnd = queue.length === 0 || !currentSong || (!isShuffle && queue.findIndex((x) => x.id === currentSong.id) === queue.length - 1);
    if (autoPlayNext && !atEnd) nextTrack();
    else setIsPlaying(false);
  };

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

  // ---- Queue (a song is in it at most once) ----
  const insertAfterCurrent = (q: Song[], song: Song) => {
    const rest = q.filter((s) => s.id !== song.id);
    const at = rest.findIndex((s) => s.id === currentSong?.id);
    return [...rest.slice(0, at + 1), song, ...rest.slice(at + 1)];
  };
  const withCurrent = (q: Song[]) => (currentSong && !q.some((s) => s.id === currentSong.id) ? [currentSong, ...q] : q);
  const playNext = (song: Song) => {
    if (!currentSong) return void playSong(song, [song]);
    if (song.id !== currentSong.id) setQueue((q) => insertAfterCurrent(withCurrent(q), song));
  };
  const addToQueue = (song: Song) => {
    if (!currentSong) return void playSong(song, [song]);
    if (song.id !== currentSong.id) setQueue((q) => [...withCurrent(q).filter((s) => s.id !== song.id), song]);
  };
  const removeFromQueue = (songId: string) => setQueue((q) => (songId === currentSong?.id ? q : q.filter((s) => s.id !== songId)));
  const moveInQueue = (songId: string, by: -1 | 1) =>
    setQueue((q) => {
      const i = q.findIndex((s) => s.id === songId);
      const j = i + by;
      if (i < 0 || j < 0 || j >= q.length) return q;
      const next = [...q];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  // Sleep timer. Checked against the clock, because phones slow down timers while the screen is off;
  // `currentTime` changes keep it running while music plays.
  useEffect(() => {
    if (typeof sleepAt !== 'number') return;
    const check = () => {
      if (Date.now() < sleepAt) return;
      setSleepAt(null);
      pauseSong();
    };
    check();
    const t = setInterval(check, 5000);
    return () => clearInterval(t);
  }, [sleepAt, Math.floor(currentTime / 5)]);

  // ---- Lock screen, notification and headset controls ----
  const controls = useRef({ play: () => {}, pause: () => {}, next: () => {}, prev: () => {}, seek: (_t: number) => {}, skip: (_s: number) => {} });
  controls.current = {
    play: () => void audioRef.current?.play().then(() => setIsPlaying(true)).catch(() => {}),
    pause: () => pauseSong(),
    next: () => nextTrack(),
    prev: () => prevTrack(),
    seek: (t) => seek(t),
    skip: (sec) => skipBy(sec),
  };
  useEffect(() => {
    const ms = navigator.mediaSession;
    if (!ms) return;
    const on = (action: MediaSessionAction, fn: MediaSessionActionHandler) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        // this browser doesn't know the action
      }
    };
    on('play', () => controls.current.play());
    on('pause', () => controls.current.pause());
    on('nexttrack', () => controls.current.next());
    on('previoustrack', () => controls.current.prev());
    on('seekto', (d) => d.seekTime !== undefined && controls.current.seek(d.seekTime));
    on('seekforward', (d) => controls.current.skip(d.seekOffset || 15));
    on('seekbackward', (d) => controls.current.skip(-(d.seekOffset || 15)));
    // The phone itself can pause music (a call, headphones pulled out): show that in the app too.
    const audio = audioRef.current;
    const onPause = () => audio && !audio.ended && setIsPlaying(false);
    const onPlay = () => audio && !audio.src.startsWith('data:audio/wav;base64,UklGRiQAAAB') && setIsPlaying(true);
    audio?.addEventListener('pause', onPause);
    audio?.addEventListener('play', onPlay);
    return () => {
      audio?.removeEventListener('pause', onPause);
      audio?.removeEventListener('play', onPlay);
    };
  }, []);
  useEffect(() => {
    if (!navigator.mediaSession || typeof MediaMetadata === 'undefined') return;
    navigator.mediaSession.metadata = currentSong
      ? new MediaMetadata({
          title: currentSong.title,
          artist: currentSong.artistName,
          album: currentSong.albumTitle && currentSong.albumTitle !== 'Single' ? currentSong.albumTitle : 'Zema',
          artwork: [{ src: new URL(currentSong.coverUrl, window.location.href).href, sizes: '512x512' }],
        })
      : null;
  }, [currentSong?.id]);
  useEffect(() => {
    if (navigator.mediaSession) navigator.mediaSession.playbackState = !currentSong ? 'none' : isPlaying ? 'playing' : 'paused';
  }, [isPlaying, currentSong?.id]);
  useEffect(() => {
    if (!navigator.mediaSession?.setPositionState || !currentSong || !Number.isFinite(duration) || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({ duration, position: Math.min(currentTime, duration), playbackRate: isEpisode(currentSong) ? playbackRate : 1 });
    } catch {
      // ignore: only the progress bar on the lock screen
    }
  }, [Math.floor(currentTime / 5), duration, currentSong?.id]);

  const setBitrate = (b: Bitrate) => {
    setBitrateState(b);
    saveToAccount({ preferredQuality: b });
  };

  // Data Saver overrides the chosen quality while it is on; turning it off restores that choice.
  const setDataSaver = (ds: boolean) => {
    setDataSaverState(ds);
    saveToAccount({ dataSaver: ds });
  };

  const setNetwork = (net: NetworkCondition) => {
    setNetworkState(net);
    if (net === 'slow') {
      setDataSaverState(true);
      setBitrateState('32k');
    }
  };

  /**
   * Downloads the real audio to the device at the chosen download quality (32 kbps with Data Saver),
   * shows real progress, and stores lyrics so they work offline too.
   */
  const downloadSong = async (song: Song) => {
    if (downloadProgress[song.id] !== undefined) return;
    const quality = dataSaver ? '32k' : downloadQuality;
    const src = bestFileFor(song.fileUrls, quality);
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
        autoPlayNext,
        setAutoPlayNext,
        playError,
        sleepAt,
        setSleepTimer,
        playNext,
        addToQueue,
        removeFromQueue,
        moveInQueue,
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
        effectiveQuality,
        downloadQuality,
        setDownloadQuality,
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
        playbackRate,
        setPlaybackRate,
        skipBy,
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
