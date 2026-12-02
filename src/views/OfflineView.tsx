// Downloads: songs stored on this device. They play with no internet and use no data.
import { tr } from '../utils/tr';
import React, { useEffect, useState } from 'react';
import { Download, Trash2, Play, Pause, HardDrive, WifiOff, Wifi } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { InstallAppButton } from '../components/InstallAppButton';

const mb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
const qualityLabel = (q: string) => (q === '32k' ? 'Data saver (32 kbps)' : q === '64k' ? 'Standard (64 kbps)' : q === '128k' ? 'High (128 kbps)' : q);

export const OfflineView: React.FC = () => {
  const { offlineTracks, removeDownload, playSong, currentSong, isPlaying, togglePlay, network, refreshOfflineTracks } = usePlayer();
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    refreshOfflineTracks();
  }, []);

  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setStorage({ usage: e.usage || 0, quota: e.quota || 0 })).catch(() => {});
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
  }, [offlineTracks.length]);

  const tracks = [...offlineTracks].sort((a, b) => b.downloadedAt - a.downloadedAt);
  const total = tracks.reduce((sum, t) => sum + t.sizeBytes, 0);
  const songs = tracks.map((t) => t.song);
  const offline = network === 'offline';

  const clearAll = async () => {
    for (const t of tracks) await removeDownload(t.song.id);
    setConfirmClear(false);
  };

  return (
    <div className="space-y-6 pb-28">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">{tr('Downloads')}</h1>
          <p className="text-sm text-[#bac9cd] mt-1">{tr('Songs saved on this device play without internet and use no data.')}</p>
        </div>
        <div className="flex items-center gap-2">
          <InstallAppButton />
          {songs.length > 0 && (
            <button
              type="button"
              onClick={() => playSong(songs[0], songs)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" /> {tr('Play all')}
            </button>
          )}
        </div>
      </header>

      <div
        role="status"
        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm border ${
          offline ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-[#00ddfa]/5 border-[#00ddfa]/20 text-[#c8f6ff]'
        }`}
      >
        {offline ? <WifiOff className="w-4 h-4 flex-shrink-0" /> : <Wifi className="w-4 h-4 flex-shrink-0" />}
        {offline
          ? tr("You're offline. Your downloaded songs still play.")
          : tr('Tap the download button in the player to save the song that is playing.')}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#1c1b1d] border border-white/10 rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#859397]">{tr('Downloaded songs')}</p>
          <p className="text-2xl font-bold text-white mt-1">{tracks.length}</p>
        </div>
        <div className="bg-[#1c1b1d] border border-white/10 rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#859397]">{tr('Space used')}</p>
          <p className="text-2xl font-bold text-white mt-1">{mb(total)}</p>
        </div>
        <div className="bg-[#1c1b1d] border border-white/10 rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#859397] flex items-center gap-1">
            <HardDrive className="w-3.5 h-3.5" /> {tr('Free for downloads')}
          </p>
          <p className="text-2xl font-bold text-white mt-1">{storage ? mb(Math.max(0, storage.quota - storage.usage)) : '—'}</p>
          {persisted === false && tracks.length > 0 && (
            <p className="text-[11px] text-[#859397] mt-1">{tr('Your browser may clear downloads if the phone runs out of space. Installing Zema helps keep them.')}</p>
          )}
        </div>
      </div>

      {tracks.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-white/10 rounded-2xl space-y-3">
          <Download className="w-10 h-10 mx-auto text-[#859397]" />
          <p className="text-white font-semibold">{tr('No downloads yet')}</p>
          <p className="text-sm text-[#bac9cd] max-w-sm mx-auto">
            While a song is playing, tap <strong>Download</strong> in the player. It's saved at a data-friendly quality, with its lyrics.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-white/5 bg-[#1c1b1d] border border-white/10 rounded-2xl overflow-hidden">
          {tracks.map((t) => {
            const playing = currentSong?.id === t.song.id && isPlaying;
            return (
              <li key={t.song.id} className="flex items-center gap-3 px-4 py-3">
                <img src={t.song.coverUrl} alt="" className="w-12 h-12 rounded-lg object-cover bg-[#2a2a2c]" />
                <div className="min-w-0 flex-1">
                  <p className="text-white font-semibold truncate">{t.song.title}</p>
                  <p className="text-xs text-[#859397] truncate">
                    {t.song.artistName} · {mb(t.sizeBytes)} · {qualityLabel(t.quality)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (currentSong?.id === t.song.id ? togglePlay() : playSong(t.song, songs))}
                  aria-label={playing ? `Pause ${t.song.title}` : `Play ${t.song.title}`}
                  className="w-10 h-10 rounded-full bg-[#00ddfa] text-[#001f25] flex items-center justify-center cursor-pointer"
                >
                  {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => removeDownload(t.song.id)}
                  aria-label={`Delete download of ${t.song.title}`}
                  title={tr('Delete download')}
                  className="w-10 h-10 rounded-full text-[#bac9cd] hover:text-red-300 hover:bg-red-500/10 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {tracks.length > 1 && (
        <div className="flex justify-end">
          {confirmClear ? (
            <span className="flex items-center gap-2 text-sm">
              <span className="text-[#bac9cd]">{tr('Delete all')} {tracks.length} downloads?</span>
              <button type="button" onClick={clearAll} className="px-3 py-1.5 rounded-full bg-red-500 text-white text-xs font-bold cursor-pointer">
                {tr('Delete all')}
              </button>
              <button type="button" onClick={() => setConfirmClear(false)} className="px-3 py-1.5 rounded-full bg-[#2a2a2c] text-xs font-bold cursor-pointer">
                {tr('Cancel')}
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmClear(true)} className="text-xs text-[#859397] hover:text-red-300 cursor-pointer">
              {tr('Delete all downloads')}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
