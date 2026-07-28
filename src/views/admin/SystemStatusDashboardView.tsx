import React, { useState, useEffect } from 'react';

interface SystemStatusDashboardViewProps {
  onBack?: () => void;
}

export const SystemStatusDashboardView: React.FC<SystemStatusDashboardViewProps> = ({ onBack }) => {
  const [utcTime, setUtcTime] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setUtcTime(now.toISOString().split('T')[1].split('.')[0] + ' UTC');
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-8 animate-fadeIn text-[#e5e2e1] font-sans">
      {/* Sub-Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#2a2a2a]">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase font-bold mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>SYSTEM HEALTH ENGINE</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#00daf6] tracking-tight">
            Zema <span className="text-[#e5e2e1] font-light">System Status</span>
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end font-mono text-xs">
            <span className="text-[#bac9cd] uppercase text-[10px]">Last Sync</span>
            <span className="text-[#00daf6] font-bold">{utcTime || '12:44:02 UTC'}</span>
          </div>
          <span className="material-symbols-outlined text-[#00daf6] animate-spin">sync</span>
        </div>
      </div>

      {/* Top Section: Global Health & Performance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Central Status Card */}
        <div className="lg:col-span-4 glass-panel p-8 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col items-center justify-center text-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
            <span className="material-symbols-outlined text-[48px] text-emerald-400" style={{ fontVariationSettings: "'FILL' 1" }}>
              check_circle
            </span>
          </div>
          <h2 className="text-2xl font-bold mb-2 text-[#e5e2e1]">Systems Operational</h2>
          <p className="text-[#bac9cd] text-xs max-w-[240px]">
            All core services are performing within normal parameters.
          </p>
          <div className="mt-6">
            <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full font-mono text-xs text-emerald-400 uppercase font-bold">
              Uptime 99.98%
            </span>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* API Latency */}
          <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">
                  API Latency
                </span>
                <span className="material-symbols-outlined text-[#00daf6]">speed</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-[#e5e2e1]">42</span>
                <span className="text-[#00daf6] font-mono text-xs font-bold">ms</span>
              </div>
            </div>
            <div className="mt-4 h-12 w-full flex items-end gap-1">
              <div className="flex-1 bg-[#00daf6]/20 h-[40%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 h-[60%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 h-[50%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/40 h-[80%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/60 h-[45%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6] h-[30%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/30 h-[55%] rounded-t-sm"></div>
            </div>
          </div>

          {/* Database Load */}
          <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">
                  Database Pool
                </span>
                <span className="material-symbols-outlined text-[#FFD700]">database</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-[#e5e2e1]">28</span>
                <span className="text-[#FFD700] font-mono text-xs font-bold">% LOAD</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-[#353534] h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#FFD700] h-full w-[28%] shadow-[0_0_8px_rgba(255,215,0,0.5)]"></div>
              </div>
              <div className="flex justify-between mt-2 font-mono text-[10px]">
                <span className="text-[#bac9cd]">4.2k ops/sec</span>
                <span className="text-emerald-400 font-bold">HEALTHY</span>
              </div>
            </div>
          </div>

          {/* Node Health */}
          <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">
                  Streaming Nodes
                </span>
                <span className="material-symbols-outlined text-[#00daf6]">router</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-[#e5e2e1]">124</span>
                <span className="text-[#bac9cd] font-mono text-xs">/ 124</span>
              </div>
            </div>
            <div className="mt-4 flex gap-1.5 flex-wrap">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: Topology & Uptime */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Service Topology Map */}
        <div className="lg:col-span-7 glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col min-h-[380px]">
          <div className="p-5 border-b border-[#2a2a2a] flex justify-between items-center bg-[#1c1b1b]/50">
            <h3 className="font-bold text-sm text-[#e5e2e1] uppercase tracking-tight">
              Global Service Topology
            </h3>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#00daf6]"></div>
              <span className="font-mono text-[10px] text-[#bac9cd]">ACTIVE NODES</span>
            </div>
          </div>
          <div className="flex-1 relative bg-[#0e0e0e] flex items-center justify-center p-8 overflow-hidden">
            {/* World Map Grid Shader simulation */}
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(circle, #3b494c 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            ></div>

            {/* Node: Addis Ababa */}
            <div className="absolute top-[55%] left-[50%] flex flex-col items-center group cursor-pointer">
              <div className="w-4 h-4 bg-[#00daf6] rounded-full animate-pulse shadow-[0_0_15px_#00daf6]"></div>
              <div className="mt-2 glass-panel px-3 py-1 rounded-lg text-center backdrop-blur-xl border border-[#00daf6]/30 bg-[#201f1f]/80">
                <span className="font-mono text-xs font-bold block text-white">ADDIS ABABA</span>
                <span className="text-[10px] font-mono text-[#00daf6]">MASTER NODE • 12ms</span>
              </div>
            </div>

            {/* Node: Nairobi */}
            <div className="absolute top-[75%] left-[58%] flex flex-col items-center group cursor-pointer">
              <div className="w-4 h-4 bg-[#00daf6] rounded-full animate-pulse shadow-[0_0_15px_#00daf6]"></div>
              <div className="mt-2 glass-panel px-3 py-1 rounded-lg text-center backdrop-blur-xl border border-[#00daf6]/30 bg-[#201f1f]/80">
                <span className="font-mono text-xs font-bold block text-white">NAIROBI</span>
                <span className="text-[10px] font-mono text-[#00daf6]">EDGE NODE • 18ms</span>
              </div>
            </div>

            {/* Node: Frankfurt */}
            <div className="absolute top-[25%] left-[42%] flex flex-col items-center group cursor-pointer">
              <div className="w-4 h-4 bg-[#00daf6] rounded-full animate-pulse shadow-[0_0_15px_#00daf6]"></div>
              <div className="mt-2 glass-panel px-3 py-1 rounded-lg text-center backdrop-blur-xl border border-[#00daf6]/30 bg-[#201f1f]/80">
                <span className="font-mono text-xs font-bold block text-white">FRANKFURT</span>
                <span className="text-[10px] font-mono text-[#00daf6]">RELAY • 45ms</span>
              </div>
            </div>
          </div>
        </div>

        {/* Uptime Chart 7 Days */}
        <div className="lg:col-span-5 glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col">
          <div className="p-5 border-b border-[#2a2a2a] bg-[#1c1b1b]/50">
            <h3 className="font-bold text-sm text-[#e5e2e1] uppercase tracking-tight">
              Availability Index (7D)
            </h3>
          </div>
          <div className="flex-1 p-5 flex flex-col justify-around space-y-4">
            {/* Service 1 */}
            <div className="space-y-2">
              <div className="flex justify-between items-center font-mono text-xs">
                <span className="text-[#e5e2e1] uppercase">Streaming API</span>
                <span className="text-emerald-400 font-bold">100%</span>
              </div>
              <div className="flex gap-[2px]">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div key={i} className="h-6 flex-1 bg-emerald-400/80 rounded-sm"></div>
                ))}
              </div>
            </div>

            {/* Service 2 */}
            <div className="space-y-2">
              <div className="flex justify-between items-center font-mono text-xs">
                <span className="text-[#e5e2e1] uppercase">Auth Service</span>
                <span className="text-emerald-400 font-bold">99.9%</span>
              </div>
              <div className="flex gap-[2px]">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-6 flex-1 rounded-sm ${i === 8 ? 'bg-[#FFD700]' : 'bg-emerald-400/80'}`}
                  ></div>
                ))}
              </div>
            </div>

            {/* Service 3 */}
            <div className="space-y-2">
              <div className="flex justify-between items-center font-mono text-xs">
                <span className="text-[#e5e2e1] uppercase">CDN / Assets</span>
                <span className="text-emerald-400 font-bold">100%</span>
              </div>
              <div className="flex gap-[2px]">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div key={i} className="h-6 flex-1 bg-emerald-400/80 rounded-sm"></div>
                ))}
              </div>
            </div>

            <div className="mt-2 flex justify-between font-mono text-[10px] text-[#bac9cd]">
              <span>7 DAYS AGO</span>
              <span>TODAY</span>
            </div>
          </div>
        </div>
      </div>

      {/* Incident History Log */}
      <div className="glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
        <div className="p-5 border-b border-[#2a2a2a] flex justify-between items-center">
          <h3 className="font-bold text-sm text-[#e5e2e1] uppercase tracking-tight">Incident History</h3>
          <button type="button" className="text-[#00daf6] font-mono text-xs hover:underline cursor-pointer">
            View Full Archive
          </button>
        </div>
        <div className="divide-y divide-[#2a2a2a]/50">
          <div className="p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between hover:bg-white/5 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 flex items-center justify-center text-[#FFD700]">
                <span className="material-symbols-outlined">warning</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#e5e2e1]">Partial Outage: Addis Ababa CDN Cluster</p>
                <p className="font-mono text-[10px] text-[#bac9cd] mt-1 uppercase">Resolved within 14 minutes • May 22, 14:02 UTC</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-400/30 text-emerald-400 font-mono text-[10px] font-bold uppercase">
              RESOLVED
            </span>
          </div>

          <div className="p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between hover:bg-white/5 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 flex items-center justify-center text-[#00daf6]">
                <span className="material-symbols-outlined">build</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#e5e2e1]">Scheduled Maintenance: PostgreSQL Database Migration</p>
                <p className="font-mono text-[10px] text-[#bac9cd] mt-1 uppercase">Completed • May 18, 02:00 UTC</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-400/30 text-emerald-400 font-mono text-[10px] font-bold uppercase">
              COMPLETED
            </span>
          </div>

          <div className="p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between hover:bg-white/5 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 flex items-center justify-center text-[#ffb4ab]">
                <span className="material-symbols-outlined">dangerous</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#e5e2e1]">Major Outage: Search Engine Indexing</p>
                <p className="font-mono text-[10px] text-[#bac9cd] mt-1 uppercase">Resolved within 1.2 Hours • May 12, 18:30 UTC</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-400/30 text-emerald-400 font-mono text-[10px] font-bold uppercase">
              RESOLVED
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
