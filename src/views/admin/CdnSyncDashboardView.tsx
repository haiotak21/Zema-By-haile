import React, { useState, useEffect } from 'react';

export const CdnSyncDashboardView: React.FC = () => {
  const [logItems, setLogItems] = useState([
    { time: '14:02:41', type: '[SYNC]', target: 'asset_3812_ethio_jazz_hq.flac → Dire Dawa', status: 'OK', statusColor: 'text-[#FFD700]' },
    { time: '14:02:38', type: '[SYNC]', target: 'cover_art_tizita_v2.webp → Global Cache', status: '92%', statusColor: 'text-[#00daf6]' },
    { time: '14:02:35', type: '[PURGE]', target: '/api/v1/trending/ethiopia', status: 'OK', statusColor: 'text-[#FFD700]' },
    { time: '14:02:31', type: '[SYNC]', target: 'asset_9921_rerec_2024.mp3 → Addis Main', status: '100%', statusColor: 'text-[#00daf6]' },
    { time: '14:02:22', type: '[SYNC]', target: 'metadata_header_v12.json → Bahir Dar', status: 'OK', statusColor: 'text-[#FFD700]' },
  ]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const targets = [
        'asset_7712_new_single.flac → Addis Main',
        'cover_album_882.webp → Gondar',
        '/cache/user/profile_1122 → Mekelle',
        'asset_2231_remix.mp3 → Dire Dawa',
      ];
      const randomTarget = targets[Math.floor(Math.random() * targets.length)];
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-GB', { hour12: false });

      setLogItems((prev) => [
        { time: timeStr, type: '[SYNC]', target: randomTarget, status: 'OK', statusColor: 'text-[#FFD700]' },
        ...prev.slice(0, 15),
      ]);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const handleForceResync = () => {
    setToastMessage('Initiating global cluster re-synchronization. Signal sent to all 5 edge regions.');
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handlePurgeCache = () => {
    setToastMessage('Purging L1/L2 global cache across edge nodes...');
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-8 animate-fadeIn text-[#e5e2e1] font-sans">
      {toastMessage && (
        <div className="fixed top-20 right-8 z-[100] bg-[#00daf6] text-[#00363e] px-5 py-3 rounded-xl font-mono text-xs font-bold shadow-2xl flex items-center gap-2 animate-bounce">
          <span className="material-symbols-outlined text-lg">info</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="flex justify-between items-center pb-4 border-b border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2 text-[#00daf6] font-mono text-xs uppercase font-bold mb-1">
            <span className="w-2 h-2 rounded-full bg-[#00daf6] animate-pulse"></span>
            <span>Edge Infrastructure Telemetry</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#e5e2e1] tracking-tight">CDN Sync Status</h1>
          <p className="text-xs text-[#bac9cd] mt-1">Multi-bitrate HLS audio propagation velocity across Ethiopian regional nodes.</p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#00daf6]/20 bg-[#00daf6]/5 text-[#00daf6] font-mono text-xs uppercase font-bold">
          <span className="w-2 h-2 rounded-full bg-[#00daf6] animate-pulse"></span>
          <span>System Live</span>
        </div>
      </div>

      {/* Global Stats Hero Section */}
      <section className="glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 flex flex-col gap-1">
          <span className="font-mono text-xs uppercase text-[#00daf6] tracking-widest font-bold">
            Global Propagation Velocity
          </span>
          <div className="flex items-baseline gap-4">
            <span className="text-6xl md:text-7xl font-black text-white tabular-nums">
              98.4<span className="text-[#00daf6]/60 text-4xl">%</span>
            </span>
            <div className="flex flex-col">
              <span className="text-[#FFD700] flex items-center font-mono text-xs font-bold">
                <span className="material-symbols-outlined text-[16px]">trending_up</span> +0.2%
              </span>
              <span className="text-[#bac9cd] text-[10px] font-mono uppercase">vs last hour</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex-1 max-w-2xl w-full h-12 bg-[#0e0e0e] rounded-full border border-[#3b494c]/20 overflow-hidden flex items-center px-2">
          <div
            className="h-8 bg-gradient-to-r from-[#00daf6]/20 via-[#00daf6] to-[#00daf6]/40 rounded-full shadow-[0_0_15px_rgba(0,218,246,0.3)] transition-all duration-1000 ease-out relative"
            style={{ width: '98.4%' }}
          ></div>
        </div>

        <div className="relative z-10 flex flex-col text-right">
          <span className="font-mono text-xs uppercase text-[#bac9cd]">Active Objects</span>
          <span className="text-2xl font-bold text-white tabular-nums">1,248,392</span>
          <span className="font-mono text-xs text-[#00daf6]/60 uppercase">Syncing: 19,402</span>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Regional Edge Nodes */}
        <section className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <h2 className="col-span-full font-mono text-xs uppercase tracking-widest text-[#bac9cd] flex items-center gap-2 font-bold">
            <span className="material-symbols-outlined text-[18px]">hub</span>
            <span>Regional Edge Nodes</span>
          </h2>

          {/* Addis Main Node */}
          <div className="glass-panel p-5 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all duration-300 group hover:border-[#00daf6]/30">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-base text-white font-bold">Addis Main</h3>
                <span className="font-mono text-[10px] text-[#00daf6]/80 uppercase">Primary Core</span>
              </div>
              <span className="px-2 py-0.5 bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 rounded font-mono text-[9px] uppercase font-bold">
                Healthy
              </span>
            </div>
            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Cache Hit Ratio</span>
                <span className="text-white font-bold tabular-nums">99.2%</span>
              </div>
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Disk Usage</span>
                <div className="flex items-center gap-2 w-24">
                  <div className="flex-1 h-1 bg-[#2a2a2a] rounded-full overflow-hidden">
                    <div className="h-full bg-[#FFD700] w-[64%]"></div>
                  </div>
                  <span className="text-white font-bold tabular-nums text-[11px]">64%</span>
                </div>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-[#bac9cd] text-[10px] uppercase">Latency</span>
                <span className="text-[#00daf6] font-bold tabular-nums">12ms</span>
              </div>
            </div>
          </div>

          {/* Bahir Dar Node */}
          <div className="glass-panel p-5 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all duration-300 group hover:border-[#00daf6]/30">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-base text-white font-bold">Bahir Dar</h3>
                <span className="font-mono text-[10px] text-[#00daf6]/80 uppercase">North Edge</span>
              </div>
              <span className="px-2 py-0.5 bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 rounded font-mono text-[9px] uppercase font-bold">
                Healthy
              </span>
            </div>
            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Cache Hit Ratio</span>
                <span className="text-white font-bold tabular-nums">94.8%</span>
              </div>
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Disk Usage</span>
                <div className="flex items-center gap-2 w-24">
                  <div className="flex-1 h-1 bg-[#2a2a2a] rounded-full overflow-hidden">
                    <div className="h-full bg-[#00daf6] w-[42%]"></div>
                  </div>
                  <span className="text-white font-bold tabular-nums text-[11px]">42%</span>
                </div>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-[#bac9cd] text-[10px] uppercase">Latency</span>
                <span className="text-[#00daf6] font-bold tabular-nums">28ms</span>
              </div>
            </div>
          </div>

          {/* Dire Dawa Node */}
          <div className="glass-panel p-5 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all duration-300 group hover:border-[#00daf6]/30">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-base text-white font-bold">Dire Dawa</h3>
                <span className="font-mono text-[10px] text-[#00daf6]/80 uppercase">East Edge</span>
              </div>
              <span className="px-2 py-0.5 bg-[#FFD700]/10 text-[#FFD700] border border-[#FFD700]/20 rounded font-mono text-[9px] uppercase font-bold">
                High Traffic
              </span>
            </div>
            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Cache Hit Ratio</span>
                <span className="text-white font-bold tabular-nums">88.1%</span>
              </div>
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Disk Usage</span>
                <div className="flex items-center gap-2 w-24">
                  <div className="flex-1 h-1 bg-[#2a2a2a] rounded-full overflow-hidden">
                    <div className="h-full bg-[#ffb4ab] w-[89%]"></div>
                  </div>
                  <span className="text-white font-bold tabular-nums text-[11px]">89%</span>
                </div>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-[#bac9cd] text-[10px] uppercase">Latency</span>
                <span className="text-[#FFD700] font-bold tabular-nums">42ms</span>
              </div>
            </div>
          </div>

          {/* Gondar Node */}
          <div className="glass-panel p-5 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all duration-300 group hover:border-[#00daf6]/30">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-base text-white font-bold">Gondar</h3>
                <span className="font-mono text-[10px] text-[#00daf6]/80 uppercase">Northwest Edge</span>
              </div>
              <span className="px-2 py-0.5 bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 rounded font-mono text-[9px] uppercase font-bold">
                Healthy
              </span>
            </div>
            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Cache Hit Ratio</span>
                <span className="text-white font-bold tabular-nums">91.5%</span>
              </div>
              <div className="flex justify-between items-end border-b border-white/5 pb-2">
                <span className="text-[#bac9cd] text-[10px] uppercase">Disk Usage</span>
                <div className="flex items-center gap-2 w-24">
                  <div className="flex-1 h-1 bg-[#2a2a2a] rounded-full overflow-hidden">
                    <div className="h-full bg-[#00daf6] w-[35%]"></div>
                  </div>
                  <span className="text-white font-bold tabular-nums text-[11px]">35%</span>
                </div>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-[#bac9cd] text-[10px] uppercase">Latency</span>
                <span className="text-[#00daf6] font-bold tabular-nums">31ms</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right Panel Controls & Log */}
        <aside className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          <div className="glass-panel p-5 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border-l-4 border-l-[#00daf6] border border-[#3b494c]/30 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-widest text-[#00daf6] flex items-center gap-2 font-bold">
              <span className="material-symbols-outlined text-[18px]">terminal</span>
              <span>Admin Override</span>
            </h2>
            <div className="grid grid-cols-1 gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={handleForceResync}
                className="w-full flex items-center justify-between px-4 py-3.5 bg-[#00daf6] text-[#001f25] rounded-lg font-bold hover:scale-[1.02] active:scale-95 transition-all cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.2)]"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">sync</span>
                  <span>Force Global Re-sync</span>
                </span>
                <span className="material-symbols-outlined text-base">autorenew</span>
              </button>

              <button
                type="button"
                onClick={handlePurgeCache}
                className="w-full flex items-center justify-between px-4 py-3.5 bg-[#2a2a2a] border border-[#3b494c]/20 text-white rounded-lg font-bold hover:bg-[#ffb4ab]/10 hover:border-[#ffb4ab]/30 hover:text-[#ffb4ab] active:scale-95 transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">delete_sweep</span>
                  <span>Purge Global Cache</span>
                </span>
                <span className="font-mono text-[10px] opacity-50 uppercase">L1/L2 Only</span>
              </button>
            </div>
          </div>

          {/* Propagation Log */}
          <div className="glass-panel flex-1 flex flex-col rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden min-h-[300px]">
            <div className="p-4 border-b border-[#2a2a2a] flex justify-between items-center bg-[#2a2a2a]/50">
              <h2 className="font-mono text-xs uppercase tracking-widest text-[#bac9cd] flex items-center gap-2 font-bold">
                <span className="material-symbols-outlined text-[18px]">list_alt</span>
                <span>Propagation Log</span>
              </h2>
              <span className="text-[10px] font-mono text-[#00daf6] animate-pulse font-bold">LIVE</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 font-mono text-xs">
              {logItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-xs border-b border-white/5 pb-1.5">
                  <span className="text-[#bac9cd] shrink-0 font-mono">{item.time}</span>
                  <span className="text-[#00daf6] shrink-0 font-bold">{item.type}</span>
                  <span className="text-white truncate max-w-[180px]">{item.target}</span>
                  <span className={`ml-auto font-bold ${item.statusColor}`}>{item.status}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
