import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, BarChart3 } from 'lucide-react';
import { Song, Lyrics, SystemMetrics } from '../types';

export const AdminDashboardView: React.FC = () => {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [pendingSongs, setPendingSongs] = useState<Song[]>([]);
  const [pendingLyrics, setPendingLyrics] = useState<Lyrics[]>([]);
  const [rejectionComment, setRejectionComment] = useState<string>('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const [mRes, pRes] = await Promise.all([
        fetch('/api/admin/metrics'),
        fetch('/api/admin/pending-approvals'),
      ]);
      const mData = await mRes.json();
      const pData = await pRes.json();

      setMetrics(mData || null);
      setPendingSongs(pData.pendingSongs || []);
      setPendingLyrics(pData.pendingLyrics || []);
    } catch {
      // fallback
    }
  };

  const handleModerateSong = async (songId: string, approve: boolean) => {
    try {
      await fetch('/api/admin/moderate-song', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ songId, approve }),
      });
      fetchAdminData();
    } catch {
      // fallback
    }
  };

  const handleModerateLyrics = async (lyricsId: string, approve: boolean) => {
    try {
      await fetch('/api/admin/moderate-lyrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lyricsId, approve, rejectionReason: rejectionComment }),
      });
      setRejectionComment('');
      fetchAdminData();
    } catch {
      // fallback
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-8 bg-gradient-to-r from-neutral-900 to-[#0a0a0a] border border-white/5 rounded-3xl shadow-2xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-xs font-bold border border-yellow-500/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Platform Owner & Administrator Control</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Zema Admin Dashboard</h1>
          <p className="text-xs text-white/50">
            Monitor HLS multi-bitrate distribution, buffering health metrics, and moderate artist songs/lyrics.
          </p>
        </div>
      </div>

      {/* System Metrics Overview */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 bg-white/5 border border-white/5 rounded-2xl space-y-1">
            <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Total Streams Served</span>
            <div className="text-2xl font-bold text-yellow-500">{metrics.totalStreams.toLocaleString()}</div>
          </div>

          <div className="p-5 bg-white/5 border border-white/5 rounded-2xl space-y-1">
            <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Avg Buffering Latency</span>
            <div className="text-2xl font-bold text-yellow-500">{metrics.averageBufferingMs} ms</div>
          </div>

          <div className="p-5 bg-white/5 border border-white/5 rounded-2xl space-y-1">
            <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">CDN Edge Throughput</span>
            <div className="text-2xl font-bold text-white">{metrics.cdnBandwidthMbps} Mbps</div>
          </div>

          <div className="p-5 bg-white/5 border border-white/5 rounded-2xl space-y-1">
            <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Download Success Rate</span>
            <div className="text-2xl font-bold text-emerald-400">{metrics.downloadSuccessRate}%</div>
          </div>
        </div>
      )}

      {/* HLS Bitrate Distribution Card */}
      <div className="p-6 bg-white/5 border border-white/5 rounded-2xl space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-yellow-500" />
          <span>Active Bitrate Distribution across Ethiopian Listener Base</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { rate: '32 kbps (Data Saver)', percent: 38, color: 'bg-yellow-500' },
            { rate: '64 kbps (Standard)', percent: 32, color: 'bg-emerald-500' },
            { rate: '128 kbps (HD)', percent: 20, color: 'bg-blue-400' },
            { rate: '192 kbps (Ultra)', percent: 10, color: 'bg-purple-400' },
          ].map((item, i) => (
            <div key={i} className="p-4 bg-[#121212] border border-white/10 rounded-xl space-y-2">
              <div className="flex justify-between text-white/80">
                <span className="text-[11px] font-semibold">{item.rate}</span>
                <span className="font-mono text-yellow-500">{item.percent}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.percent}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Moderation Queue */}
      <div className="space-y-6">
        <h3 className="text-base font-bold text-white">Content Moderation Queue</h3>

        {/* Songs Queue */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">
            Pending Song Uploads ({pendingSongs.length})
          </h4>

          {pendingSongs.length > 0 ? (
            <div className="space-y-2">
              {pendingSongs.map((song) => (
                <div
                  key={song.id}
                  className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-2xl"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={song.coverUrl}
                      alt={song.title}
                      className="w-11 h-11 rounded-lg object-cover border border-white/10"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h5 className="text-sm font-semibold text-white">{song.title} ({song.amharicTitle || 'Song'})</h5>
                      <p className="text-xs text-white/50">{song.artistName} • Genre: {song.genre}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleModerateSong(song.id, true)}
                      className="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Publish
                    </button>
                    <button
                      onClick={() => handleModerateSong(song.id, false)}
                      className="px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 bg-white/5 border border-white/5 text-center text-xs text-white/40 rounded-xl">
              No pending song uploads in queue.
            </div>
          )}
        </div>

        {/* Lyrics Queue */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">
            Pending LRC Lyrics Submissions ({pendingLyrics.length})
          </h4>

          {pendingLyrics.length > 0 ? (
            <div className="space-y-2">
              {pendingLyrics.map((lyric) => (
                <div key={lyric.id} className="p-5 bg-white/5 border border-white/5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="text-sm font-semibold text-white">Lyrics for Song ID: {lyric.songId}</h5>
                      <p className="text-xs text-white/50">Uploaded by Artist: {lyric.uploadedBy}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleModerateLyrics(lyric.id, true)}
                        className="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Publish Lyrics
                      </button>
                      <button
                        onClick={() => handleModerateLyrics(lyric.id, false)}
                        className="px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-[#121212] border border-white/10 rounded-xl text-xs text-white/80 font-sans max-h-24 overflow-y-auto custom-scrollbar">
                    {lyric.plainText}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 bg-white/5 border border-white/5 text-center text-xs text-white/40 rounded-xl">
              No pending LRC lyrics submissions in queue.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

