import React, { useState } from 'react';
import { Download, Check, Trash2, HardDrive, Play, Pause, X, Sparkles, RefreshCw, Layers } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { Song } from '../types';

interface DemoTrack {
  id: string;
  title: string;
  artist: string;
  size: string;
  sizeMB: number;
  status: 'saved' | 'downloading';
  progress?: number;
  coverUrl: string;
  type: 'song' | 'album' | 'playlist';
  audioUrl?: string;
}

const DEFAULT_DEMO_TRACKS: DemoTrack[] = [
  {
    id: 'd1',
    title: 'Midnight Pulse',
    artist: 'Ether Echoes',
    size: '8.4 MB',
    sizeMB: 8.4,
    status: 'saved',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDC353aEEXfhiJsnQBw2vnSyeW0kDNBE--Rw5E5M-2Kaz7gnoTG9SLR210XywHBxH8q9aMFflGoKy5MKi8TR5M5HAEo6hLfQwrr43-_0ESykeWuuI_zSbYf5JSjG6z5yIArZOoJeFBpbKgAXOlYJ-w_DgPq6GaJz2CCK5g9ZO3mNVkVlY-Xuoc3dKPeC9zc9xwgxkL6nlM5fwE91nCFePPoAISCCYmzlY_oR7hamIvxBY32FxniFqQLPk3hg6G8Ac3ozVrzksZyuKE',
    type: 'song',
  },
  {
    id: 'd2',
    title: 'Digital Horizon (Full Album)',
    artist: 'System Overload',
    size: '142.1 MB',
    sizeMB: 142.1,
    status: 'saved',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAZOhXuMO4lWqvBU4Jr3QIXv9SkmEV1HQycEBrZQNo7FW3kZFQqcsDLlonb0TE1KciUhkkNpIbYQSSWydnQu6yHAbj2zKZsXTpifSnQfl77uGLtrChhZKP3gAEVy38KiMFNFRfLQ-ueB9PRalKVHKnENOc_7GdoKbQRLki7xBs2HUKeOoiRuhH9P0FbvVnmD1g0_PcMWWMNyvAlgB38n7MowEhNtRnUfaTaAOYD0dwDhi-EwDtn5HYhVZXpXyDkba9YKF_P2zdJCw4',
    type: 'album',
  },
  {
    id: 'd3',
    title: 'Selamta (Peace)',
    artist: 'Zema Roots',
    size: '12.2 MB',
    sizeMB: 12.2,
    status: 'saved',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCIoqg6LKGSDnkfJgUQ_6t8QamEnRTKqu_2YLmuPRLNQg4_MHHaN0DuM1vQI56DAcdihJnt0WjE44RrAVmwnQ-V4zMvtyDl0ItcERElv16dEz4Je1cIqOAhCHBbGxNTieqZDhvK3dzgaXRFGQDCv9_zsFaAFBjxyVJBXo2MaeisrmyvSs2NkDsPKcGLOFH0z3V0K9YqSTJjxTWJ0sd7kSWiIymMIFHzcMoSYJy9U3MHkz6-i2iDkg7w5i1Z0P-nq-pR7ElqtTJf8RY',
    type: 'song',
  },
  {
    id: 'd4',
    title: 'Retro Synthwave',
    artist: 'Various Artists',
    size: '420.5 MB',
    sizeMB: 420.5,
    status: 'saved',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBUu-iiVV9oK5t2cDk-t-XherSM4O1m3uHMkeEapVClhcb4nerbY13_uv_uB1rla0hNfIkTlc0A4voZ8GBbbfJMkC97s-8yfDCi-ACqV0x9jwxTuafWzOgDOfGGeRgJcN3cR31BAvbqmv4LJFUAX16Rws_apF7mrV-LKnDMem8-M0M3UTR1YdhMTkFrscEPOUwVlVuc6_xa1AqjvWEeHh__0Xaylid2miCtfhVGu8rBgewShtRSXgCXKUu_pi0QvgBTCk2mC17l0T8',
    type: 'playlist',
  },
  {
    id: 'd5',
    title: 'Deep Shadows',
    artist: 'Unknown Void',
    size: '--',
    sizeMB: 0,
    status: 'downloading',
    progress: 65,
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDVE3wQPK534fgJ8xwoDXRpqbMbGCTNz45hx7RUYEsSgw9Sb0Ktf8uJGirzsdbDPqV1vWwRVtCOvrMP4SiZN8DkT06zl0iH2_u6oYLXsUpw3pWuMAc5fcOznfMEFsm_hzteVvnZ9ZS9ZfUrNCFK_M_fFcLf_k305g04Vic08DNGzrtWPty-J3Li7qjY81zzphAfn3drVpVBQx0jkS6s58kScgaC_l7yAtsjR0iYsoMKQtydc99Q-eSTKYl-2cwC5Gnzf6HnWTCPgVw',
    type: 'song',
  },
];

export const OfflineView: React.FC = () => {
  const { offlineTracks, removeDownload, playSong, currentSong, isPlaying } = usePlayer();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'all' | 'playlists' | 'albums' | 'songs'>('all');
  const [demoList, setDemoList] = useState<DemoTrack[]>(DEFAULT_DEMO_TRACKS);
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  const [cleanedMessage, setCleanedMessage] = useState<string | null>(null);

  // Compute total usage
  const realOfflineBytes = offlineTracks.reduce((acc, tr) => acc + (tr.sizeBytes || 0), 0);
  const realOfflineMB = realOfflineBytes / (1024 * 1024);
  const demoMB = demoList.reduce((acc, tr) => acc + tr.sizeMB, 0);
  const totalMB = (realOfflineMB + demoMB).toFixed(1);
  const totalGB = ((realOfflineMB + demoMB) / 1024).toFixed(1);
  const usagePercentage = Math.min(100, Math.max(5, (((realOfflineMB + demoMB) / 1024) / 50) * 100)).toFixed(1);

  const handleDeleteDemo = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDemoList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDownloadAll = () => {
    alert('Starting background sync for all offline playlists and songs!');
  };

  const handleAnalyzeStorage = () => {
    setIsCleaning(true);
    setTimeout(() => {
      setIsCleaning(false);
      setCleanedMessage('Analyzed storage: 1.2 GB of unused cached audio identified. Space optimized!');
      setTimeout(() => setCleanedMessage(null), 5000);
    }, 1200);
  };

  const handlePlayDemoTrack = (item: DemoTrack) => {
    const songObj: Song = {
      id: item.id,
      title: item.title,
      amharicTitle: item.title,
      artistId: 'demo-artist',
      artistName: item.artist,
      albumTitle: item.title,
      genre: 'Ethio-Jazz / Electronic',
      duration: 212,
      fileUrls: {
        '32k': 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        '64k': 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        '128k': 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        '192k': 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      },
      coverUrl: item.coverUrl,
      playCount: 120,
      approved: true,
      releaseDate: '2026-01-01',
      scaleType: 'tizita',
    };
    playSong(songObj);
  };

  // Combine real offline tracks with demo tracks according to active filter
  const filteredDemoTracks = demoList.filter((item) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'playlists') return item.type === 'playlist';
    if (activeTab === 'albums') return item.type === 'album';
    if (activeTab === 'songs') return item.type === 'song';
    return true;
  });

  return (
    <div className="space-y-8 pb-32">
      {/* Hero Header */}
      <div className="pt-2 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <nav className="flex items-center gap-2 text-xs text-[#00ddfa] mb-3 font-medium">
              <span>Library</span>
              <span className="text-[#bac9cd]/40">/</span>
              <span className="text-[#e5e1e4] font-semibold">Downloads</span>
            </nav>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#e5e1e4] tracking-tight mb-4">
              Downloads
            </h1>

            {/* Storage Progress Bar */}
            <div className="flex items-center gap-4">
              <div className="flex-1 max-w-xs h-2 bg-[#353437] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00ddfa] shadow-[0_0_12px_rgba(0,221,250,0.6)] transition-all duration-500"
                  style={{ width: `${usagePercentage}%` }}
                />
              </div>
              <span className="text-xs text-[#bac9cd]">
                <span className="text-[#00ddfa] font-bold">{totalGB} GB</span> ({totalMB} MB) used of 50 GB
              </span>
            </div>
          </div>

          <button
            onClick={handleDownloadAll}
            className="flex items-center gap-2 px-6 py-3 bg-[#00ddfa] text-[#005d6a] font-bold text-xs rounded-full hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#00ddfa]/20 cursor-pointer self-start md:self-auto"
          >
            <Download className="w-4 h-4" />
            <span>Download All</span>
          </button>
        </div>
      </div>

      {/* Content Navigation / Filters */}
      <div className="flex items-center gap-8 border-b border-[#3b494c]/50">
        <button
          onClick={() => setActiveTab('all')}
          className={`pb-4 px-2 text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'border-b-2 border-[#00ddfa] text-[#00ddfa]'
              : 'text-[#bac9cd] hover:text-[#e5e1e4]'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setActiveTab('playlists')}
          className={`pb-4 px-2 text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'playlists'
              ? 'border-b-2 border-[#00ddfa] text-[#00ddfa]'
              : 'text-[#bac9cd] hover:text-[#e5e1e4]'
          }`}
        >
          Playlists
        </button>
        <button
          onClick={() => setActiveTab('albums')}
          className={`pb-4 px-2 text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'albums'
              ? 'border-b-2 border-[#00ddfa] text-[#00ddfa]'
              : 'text-[#bac9cd] hover:text-[#e5e1e4]'
          }`}
        >
          Albums
        </button>
        <button
          onClick={() => setActiveTab('songs')}
          className={`pb-4 px-2 text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'songs'
              ? 'border-b-2 border-[#00ddfa] text-[#00ddfa]'
              : 'text-[#bac9cd] hover:text-[#e5e1e4]'
          }`}
        >
          Songs
        </button>
      </div>

      {/* Downloads List Table */}
      <div className="grid grid-cols-1 gap-1">
        {/* Table Header */}
        <div className="grid grid-cols-[1fr_120px_100px_60px] items-center px-4 py-3 text-[11px] font-bold text-[#bac9cd] uppercase tracking-widest border-b border-[#3b494c]/30">
          <div>Track / Artist</div>
          <div className="text-right px-4">Size</div>
          <div className="text-center">Status</div>
          <div></div>
        </div>

        {/* Real User Offline Tracks (from IndexedDB/PlayerContext) */}
        {offlineTracks.map((item) => {
          const isCurrent = currentSong?.id === item.song.id && isPlaying;
          const mbSize = ((item.sizeBytes || 0) / (1024 * 1024)).toFixed(1);

          return (
            <div
              key={item.song.id}
              onClick={() => playSong(item.song, offlineTracks.map((t) => t.song))}
              className="group grid grid-cols-[1fr_120px_100px_60px] items-center px-4 py-3.5 hover:bg-[#353437]/30 rounded-xl transition-all cursor-pointer"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={item.song.coverUrl}
                  alt={item.song.title}
                  className="w-12 h-12 rounded-lg object-cover shadow-md shrink-0 border border-white/5"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-[#e5e1e4] truncate flex items-center gap-2">
                    <span>{item.song.title}</span>
                    {isCurrent && <span className="text-xs text-[#00ddfa] font-bold">▶ Playing</span>}
                  </h4>
                  <p className="text-xs text-[#bac9cd] truncate">{item.song.artistName}</p>
                </div>
              </div>

              <div className="text-right px-4 text-xs font-medium text-[#bac9cd]">{mbSize} MB</div>

              <div className="flex justify-center">
                <div className="bg-[#00ddfa]/10 text-[#00ddfa] px-3 py-1 rounded-full text-[10px] flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <Check className="w-3.5 h-3.5" />
                  Saved
                </div>
              </div>

              <div className="flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeDownload(item.song.id);
                  }}
                  className="text-[#bac9cd] hover:text-red-400 p-2 transition-colors cursor-pointer"
                  title="Delete Download"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Filtered Demo Tracks */}
        {filteredDemoTracks.map((item) => (
          <div
            key={item.id}
            onClick={() => handlePlayDemoTrack(item)}
            className="group grid grid-cols-[1fr_120px_100px_60px] items-center px-4 py-3.5 hover:bg-[#353437]/30 rounded-xl transition-all cursor-pointer"
          >
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={item.coverUrl}
                alt={item.title}
                className={`w-12 h-12 rounded-lg object-cover shadow-md shrink-0 border border-white/5 ${
                  item.status === 'downloading' ? 'grayscale' : ''
                }`}
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[#e5e1e4] truncate">{item.title}</h4>
                <p className="text-xs text-[#bac9cd] truncate">{item.artist}</p>
              </div>
            </div>

            <div className="text-right px-4 text-xs font-medium text-[#bac9cd]">{item.size}</div>

            <div className="flex justify-center">
              {item.status === 'saved' ? (
                <div className="bg-[#00ddfa]/10 text-[#00ddfa] px-3 py-1 rounded-full text-[10px] flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <Check className="w-3 h-3 stroke-[3]" />
                  Saved
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <div className="w-16 h-1 bg-[#353437] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#00ddfa] animate-pulse"
                      style={{ width: `${item.progress || 50}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#00ddfa] uppercase font-bold">
                    {item.progress}%
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              {item.status === 'saved' ? (
                <button
                  onClick={(e) => handleDeleteDemo(item.id, e)}
                  className="text-[#bac9cd] hover:text-red-400 p-2 transition-colors cursor-pointer"
                  title="Remove track"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={(e) => handleDeleteDemo(item.id, e)}
                  className="text-[#bac9cd] hover:text-red-400 p-2 transition-colors cursor-pointer"
                  title="Cancel download"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Storage Info / Smart Cleanup Card */}
      <div className="mt-12 bg-[#353437]/40 backdrop-blur-xl border border-white/5 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-full border-2 border-[#00ddfa]/30 bg-[#00ddfa]/10 flex items-center justify-center shrink-0">
            <HardDrive className="w-8 h-8 text-[#00ddfa]" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#e5e1e4] mb-1">Smart Cleanup</h3>
            <p className="text-sm text-[#bac9cd] max-w-md leading-relaxed">
              Free up space by removing tracks you haven't listened to in over 30 days. We've found{' '}
              <span className="text-[#00ddfa] font-bold">1.2 GB</span> of data.
            </p>
            {cleanedMessage && (
              <p className="text-xs text-emerald-400 font-semibold mt-2 animate-fade-in">
                ✓ {cleanedMessage}
              </p>
            )}
          </div>
        </div>

        <button
          onClick={handleAnalyzeStorage}
          disabled={isCleaning}
          className="px-8 py-3 bg-[#353437] hover:bg-[#353437]/80 border border-[#3b494c] text-[#e5e1e4] font-bold text-xs rounded-full transition-all cursor-pointer whitespace-nowrap active:scale-95 flex items-center gap-2"
        >
          {isCleaning ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-[#00ddfa]" />
              Analyzing...
            </>
          ) : (
            'Analyze Storage'
          )}
        </button>
      </div>
    </div>
  );
};
