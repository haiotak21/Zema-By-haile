import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';

interface OverviewDashboardViewProps {
  onBack?: () => void;
}

export const OverviewDashboardView: React.FC<OverviewDashboardViewProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [utcTime, setUtcTime] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const h = String(now.getUTCHours()).padStart(2, '0');
      const m = String(now.getUTCMinutes()).padStart(2, '0');
      const s = String(now.getUTCSeconds()).padStart(2, '0');
      setUtcTime(`${h}:${m}:${s} UTC`);
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6 animate-fadeIn text-[#e5e2e1] font-sans pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Sticky Header Section */}
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between sticky top-0 z-40 bg-[#131313]/90 backdrop-blur-xl py-3 border-b border-[#2a2a2a] gap-4">
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-1 hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Dashboard</span>
            </button>
          )}
          <h1 className="text-2xl font-black text-[#00daf6] tracking-tighter shadow-[#00daf6]/50">
            ZEMA CORE
          </h1>
          <span className="font-mono text-[10px] text-[#bac9cd] opacity-70 uppercase tracking-widest font-bold">
            SUPER ADMIN CONSOLE V4.2.0 — {user?.name || 'SUPER ADMIN'}
          </span>
        </div>

        <div className="flex items-center space-x-6">
          <div className="flex flex-col items-end font-mono">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#00daf6] animate-pulse"></span>
              <span className="text-[11px] font-bold text-[#00daf6]">SYSTEM ONLINE</span>
            </div>
            <div className="text-[10px] text-[#bac9cd]">{utcTime || '13:27:44 UTC'}</div>
          </div>
          <div className="w-12 h-12 rounded-xl glass-card bg-[#201f1f]/80 flex items-center justify-center border border-[#00daf6]/20 shadow-lg">
            <span className="material-symbols-outlined text-[#00daf6] text-2xl">admin_panel_settings</span>
          </div>
        </div>
      </header>

      {/* Expanded Metrics Row (6 Bento Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Card 1 */}
        <div className="glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold tracking-wider">
              TOTAL TRACKS
            </span>
            <span className="material-symbols-outlined text-[#00daf6] opacity-60 text-xl">library_music</span>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-[#00daf6]">842,501</span>
            <span className="text-[#00daf6] font-mono text-[10px] font-bold">+5.2%</span>
          </div>
        </div>

        {/* Card 2 */}
        <div className="glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold tracking-wider">
              TOTAL ARTISTS
            </span>
            <span className="material-symbols-outlined text-[#00daf6] opacity-60 text-xl">person</span>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-[#00daf6]">12,840</span>
            <span className="text-[#00daf6] font-mono text-[10px] font-bold">+2.1%</span>
          </div>
        </div>

        {/* Card 3 */}
        <div className="glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold tracking-wider">
              REG. LISTENERS
            </span>
            <span className="material-symbols-outlined text-[#00daf6] opacity-60 text-xl">how_to_reg</span>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-[#00daf6]">2.4M</span>
            <span className="text-[#00daf6] font-mono text-[10px] font-bold">+8.4%</span>
          </div>
        </div>

        {/* Card 4 */}
        <div className="glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold tracking-wider">
              ACTIVE NOW
            </span>
            <span className="material-symbols-outlined text-[#00daf6] opacity-60 text-xl">group</span>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-[#00daf6]">42,809</span>
            <span className="text-[#00daf6] font-mono text-[10px] font-bold">+12.4%</span>
          </div>
        </div>

        {/* Card 5 */}
        <div className="glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold tracking-wider">
              BANDWIDTH
            </span>
            <span className="material-symbols-outlined text-[#00daf6] opacity-60 text-xl">speed</span>
          </div>
          <div className="mt-4">
            <div className="flex justify-between items-end mb-1">
              <span className="text-2xl font-black text-[#00daf6]">
                850 <span className="text-xs font-normal opacity-60">Mb/s</span>
              </span>
            </div>
            <div className="w-full h-1 bg-[#353534] rounded-full overflow-hidden">
              <div className="h-full bg-[#00daf6] shadow-[0_0_8px_#00daf6] w-[70%]"></div>
            </div>
          </div>
        </div>

        {/* Card 6 */}
        <div className="glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold tracking-wider">
              NODE NODES
            </span>
            <span className="material-symbols-outlined text-[#00daf6] opacity-60 text-xl">hub</span>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-[#00daf6]">24</span>
            <span className="text-[#00daf6] font-mono text-[10px] font-bold">100% UP</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Data Modules + Status Sidebar */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left Column: Heavy Data Modules */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          {/* Regional Health Monitor */}
          <section className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col h-[460px]">
            <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex justify-between items-center">
              <div className="flex items-center space-x-2 font-mono text-xs font-bold text-[#00daf6]">
                <span className="material-symbols-outlined text-base">map</span>
                <span>REGIONAL HEALTH MONITOR</span>
              </div>
              <div className="flex space-x-4 font-mono text-[10px] font-bold">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#00daf6]"></span>
                  <span className="text-[#bac9cd]">STABLE</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#ffb4ab] animate-pulse"></span>
                  <span className="text-[#bac9cd]">DEGRADED</span>
                </div>
              </div>
            </div>

            <div className="flex-1 relative bg-[#0e0e0e] overflow-hidden">
              <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#00daf6_0.5px,transparent_0.5px)] [background-size:20px_20px]"></div>
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <div className="w-full h-full rounded-xl border border-[#00daf6]/10 flex items-center justify-center relative overflow-hidden bg-black/40">
                  <img
                    alt="Regional Health Map"
                    className="w-full h-full object-cover opacity-40 grayscale contrast-125"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDzJeDxdjRlKY0bUvRIIFYMbrLhCC7NzbBZfzfbwnm4-04yq5RObWHnyhNNYhnEM-fjZSxNfuWb6tgQucSpag2Wcs3Oq32xarhq7JoZdM5QXZxLP3JOfTt7ZamLJhcnEsqh51E73NCafvdTNfotrpo4gZzOwBgOFZSjnZtblGNDb6elt_QGl3pa7sMA8AgIzWqRlLty5Ovo5cV0sFDf3mG9ZLIl4ror_c0cvz2btc-uszeBvXiIsKjq6R0U1wgWFrPH1aT8fYrNGdo"
                  />
                  {/* Pulse Markers */}
                  <div
                    onClick={() => showToast('Addis Ababa Cluster: Latency Spike 240ms (Investigating)')}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
                  >
                    <div className="w-4 h-4 bg-[#ffb4ab] rounded-full animate-ping absolute inset-0"></div>
                    <div className="w-4 h-4 bg-[#93000a] rounded-full relative z-10 border border-[#ffb4ab]"></div>
                  </div>
                  <div
                    onClick={() => showToast('Dire Dawa Node: Stable 18ms')}
                    className="absolute top-[38%] left-[62%] group cursor-pointer"
                  >
                    <div className="w-3 h-3 bg-[#00daf6] rounded-full relative z-10 shadow-[0_0_8px_#00daf6]"></div>
                  </div>
                  <div
                    onClick={() => showToast('Mekele Node: Stable 24ms')}
                    className="absolute top-[28%] left-[55%] group cursor-pointer"
                  >
                    <div className="w-3 h-3 bg-[#00daf6] rounded-full relative z-10 shadow-[0_0_8px_#00daf6]"></div>
                  </div>
                </div>
              </div>

              {/* Ticker Banner */}
              <div className="absolute bottom-0 left-0 right-0 bg-[#1c1b1b]/90 backdrop-blur-md h-10 flex items-center border-t border-[#3b494c]/20 px-4 overflow-hidden font-mono text-xs font-bold">
                <div className="overflow-hidden whitespace-nowrap w-full">
                  <div className="animate-marquee-scroll flex space-x-12 text-[11px]">
                    <span className="text-[#ffb4ab]">ALERT: ADDIS ABABA - LATENCY SPIKE (240ms)</span>
                    <span className="text-[#00daf6]">STABLE: DIRE DAWA (18ms)</span>
                    <span className="text-[#00daf6]">STABLE: MEKELE (24ms)</span>
                    <span className="text-[#00daf6]">OPTIMAL: BAHIR DAR (12ms)</span>
                    <span className="text-[#ffb4ab]">ALERT: ADDIS ABABA - LATENCY SPIKE (240ms)</span>
                    <span className="text-[#00daf6]">STABLE: DIRE DAWA (18ms)</span>
                    <span className="text-[#00daf6]">STABLE: MEKELE (24ms)</span>
                    <span className="text-[#00daf6]">OPTIMAL: BAHIR DAR (12ms)</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Revenue Performance Module */}
          <section className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-2 font-mono text-xs font-bold text-[#00daf6]">
                <span className="material-symbols-outlined text-base">payments</span>
                <span>REVENUE PERFORMANCE</span>
              </div>
              <div className="flex space-x-2 font-mono text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => showToast('Viewing 30 Days Revenue Window')}
                  className="bg-[#353534] px-3 py-1 rounded-md text-[#bac9cd] hover:text-[#e5e2e1] cursor-pointer"
                >
                  30 DAYS
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Viewing 90 Days Revenue Window')}
                  className="bg-[#00daf6]/10 border border-[#00daf6]/30 px-3 py-1 rounded-md text-[#00daf6] cursor-pointer"
                >
                  90 DAYS
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 relative h-48 border-l border-b border-[#3b494c]/30 flex items-end px-2 pb-2">
                <svg className="absolute inset-0 w-full h-full px-4 pt-8" preserveAspectRatio="none" viewBox="0 0 400 100">
                  <path
                    className="opacity-80"
                    d="M0 80 Q 50 20, 100 60 T 200 40 T 300 10 T 400 30"
                    fill="none"
                    stroke="#00DAF6"
                    strokeWidth="2"
                  ></path>
                  <path
                    className="opacity-10"
                    d="M0 80 Q 50 20, 100 60 T 200 40 T 300 10 T 400 30 V 100 H 0 Z"
                    fill="url(#cyan-grad)"
                  ></path>
                  <defs>
                    <linearGradient id="cyan-grad" x1="0%" x2="0%" y1="0%" y2="100%">
                      <stop offset="0%" stopColor="#00DAF6" stopOpacity="0.2"></stop>
                      <stop offset="100%" stopColor="#00DAF6" stopOpacity="0"></stop>
                    </linearGradient>
                  </defs>
                </svg>
                <div className="flex justify-between w-full font-mono text-[9px] text-[#859397] mt-auto relative z-10">
                  <span>SEP 01</span>
                  <span>SEP 10</span>
                  <span>SEP 20</span>
                  <span>SEP 30</span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-[#1c1b1b] rounded-xl border border-[#3b494c]/30">
                  <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold">
                    MONTHLY RECURRING REV (MRR)
                  </span>
                  <div className="text-2xl font-black text-[#00daf6] mt-1">$42,108.00</div>
                  <div className="flex items-center space-x-1 text-[#00daf6] font-mono text-[10px] font-bold mt-1">
                    <span className="material-symbols-outlined text-[12px]">trending_up</span>
                    <span>+14.2% FROM AUG</span>
                  </div>
                </div>

                <div className="p-4 bg-[#1c1b1b] rounded-xl border border-[#3b494c]/30">
                  <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold">
                    PAYOUTS PENDING
                  </span>
                  <div className="text-2xl font-black text-[#FFD700] mt-1">$8,450.20</div>
                  <div className="font-mono text-[10px] text-[#bac9cd] font-bold mt-1">
                    112 ARTISTS WAITING
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Content Consumption Distribution */}
          <section className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-6">
            <div className="flex items-center space-x-2 mb-6 font-mono text-xs font-bold text-[#00daf6]">
              <span className="material-symbols-outlined text-base">analytics</span>
              <span>CONTENT CONSUMPTION DISTRIBUTION</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 font-mono">
              <div className="flex flex-col space-y-2">
                <div className="h-24 bg-[#00daf6] rounded-t-xl relative shadow-[0_0_10px_rgba(0,218,246,0.3)]">
                  <div className="absolute inset-0 bg-black/10 flex items-center justify-center font-bold text-white text-xs">
                    42%
                  </div>
                </div>
                <span className="text-[10px] text-center text-[#bac9cd] font-bold">ADDIS ABABA</span>
              </div>
              <div className="flex flex-col space-y-2">
                <div className="h-24 bg-[#00daf6]/60 rounded-t-xl relative mt-6">
                  <div className="absolute inset-0 bg-black/10 flex items-center justify-center font-bold text-white text-xs">
                    18%
                  </div>
                </div>
                <span className="text-[10px] text-center text-[#bac9cd] font-bold">GONDAR</span>
              </div>
              <div className="flex flex-col space-y-2">
                <div className="h-24 bg-[#00daf6]/40 rounded-t-xl relative mt-10">
                  <div className="absolute inset-0 bg-black/10 flex items-center justify-center font-bold text-white text-xs">
                    12%
                  </div>
                </div>
                <span className="text-[10px] text-center text-[#bac9cd] font-bold">BAHIR DAR</span>
              </div>
              <div className="flex flex-col space-y-2">
                <div className="h-24 bg-[#00daf6]/20 rounded-t-xl relative mt-12">
                  <div className="absolute inset-0 bg-black/10 flex items-center justify-center font-bold text-white text-xs">
                    8%
                  </div>
                </div>
                <span className="text-[10px] text-center text-[#bac9cd] font-bold">DIRE DAWA</span>
              </div>
              <div className="flex flex-col space-y-2 col-span-2 md:col-span-1">
                <div className="h-24 bg-[#00daf6]/10 rounded-t-xl relative mt-14">
                  <div className="absolute inset-0 bg-black/10 flex items-center justify-center font-bold text-white text-xs">
                    20%
                  </div>
                </div>
                <span className="text-[10px] text-center text-[#bac9cd] font-bold">OTHERS</span>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Operational & Status */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* Operational Queue */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-5">
            <div className="flex items-center space-x-2 mb-6 font-mono text-xs font-bold text-[#00daf6]">
              <span className="material-symbols-outlined text-base">assignment_turned_in</span>
              <span>OPERATIONAL QUEUE</span>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 border border-[#3b494c]/30 rounded-xl bg-[#1c1b1b]">
                <div className="flex flex-col">
                  <span className="font-bold text-[#e5e2e1] text-sm">Pending Tracks</span>
                  <span className="font-mono text-[10px] text-[#00daf6] font-bold">128 ITEMS</span>
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Navigating to Content Moderation Queue...')}
                  className="bg-[#00daf6] text-[#00363e] font-mono text-[10px] font-bold px-3 py-1.5 rounded-full hover:scale-105 transition-transform cursor-pointer"
                >
                  GO TO QUEUE
                </button>
              </div>

              <div className="flex items-center justify-between p-3 border border-[#3b494c]/30 rounded-xl bg-[#1c1b1b]">
                <div className="flex flex-col">
                  <span className="font-bold text-[#e5e2e1] text-sm">Verification Docs</span>
                  <span className="font-mono text-[10px] text-[#00daf6] font-bold">45 PENDING</span>
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Navigating to Artist Verification Queue...')}
                  className="border border-[#00daf6] text-[#00daf6] font-mono text-[10px] font-bold px-3 py-1.5 rounded-full hover:bg-[#00daf6]/10 transition-colors cursor-pointer"
                >
                  VERIFY
                </button>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="font-mono text-[10px] text-[#bac9cd] font-bold uppercase mb-4 border-b border-[#3b494c]/20 pb-2">
                INFRASTRUCTURE STATUS
              </h3>
              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-[#bac9cd]">CDN Sync</span>
                  <span className="text-[#00daf6] font-bold">99.9%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#bac9cd]">Database Latency</span>
                  <span className="text-[#00daf6] font-bold">12ms</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#bac9cd]">S3 Replication</span>
                  <span className="text-[#00daf6] font-bold">STABLE</span>
                </div>
              </div>
            </div>
          </div>

          {/* User Sentiment & Feedback */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-5">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-2 font-mono text-xs font-bold text-[#00daf6]">
                <span className="material-symbols-outlined text-base">forum</span>
                <span>USER SENTIMENT</span>
              </div>
              <div className="flex items-center space-x-1 bg-[#353534] px-2 py-0.5 rounded-lg border border-[#3b494c]/30">
                <span className="material-symbols-outlined text-[#FFD700] text-base">star</span>
                <span className="font-mono text-xs font-bold text-[#FFD700]">4.8</span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-3 border-l-2 border-[#ffb4ab] bg-[#93000a]/10 rounded-r-xl">
                <div className="flex justify-between items-start font-mono text-[10px]">
                  <span className="text-[#ffb4ab] font-bold">CRITICAL FEEDBACK</span>
                  <span className="text-[#bac9cd]">2m ago</span>
                </div>
                <p className="text-xs text-[#e5e2e1] mt-1 font-sans">
                  "Login loop detected on iOS 17.4 for some users in Bahir Dar."
                </p>
                <div className="mt-2 flex space-x-2 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => showToast('Assigned issue ticket to Mobile Engineering team.')}
                    className="text-[#00daf6] font-bold underline cursor-pointer hover:text-[#a2efff]"
                  >
                    ASSIGN DEVS
                  </button>
                </div>
              </div>

              <div className="p-3 border-l-2 border-[#00daf6] bg-[#00daf6]/5 rounded-r-xl">
                <div className="flex justify-between items-start font-mono text-[10px]">
                  <span className="text-[#00daf6] font-bold">APP STORE REVIEW</span>
                  <span className="text-[#bac9cd]">1h ago</span>
                </div>
                <p className="text-xs text-[#e5e2e1] mt-1 font-sans">
                  "The offline mode is a lifesaver. Best music app in Ethiopia!"
                </p>
              </div>
            </div>
          </div>

          {/* Recent System Events */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-5">
            <div className="flex items-center space-x-2 mb-6 font-mono text-xs font-bold text-[#00daf6]">
              <span className="material-symbols-outlined text-base">history</span>
              <span>SYSTEM EVENTS LOG</span>
            </div>

            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 font-mono text-[11px]">
              <div className="flex space-x-3 items-start border-b border-[#3b494c]/20 pb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00daf6] mt-1.5 shrink-0"></span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#00daf6] font-bold">AUTO-SCALING TRIGGERED</span>
                  <p className="text-[#bac9cd]">Cluster node-04 scaled up to 8 pods due to traffic surge.</p>
                </div>
              </div>

              <div className="flex space-x-3 items-start border-b border-[#3b494c]/20 pb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFD700] mt-1.5 shrink-0"></span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#FFD700] font-bold">DB BACKUP COMPLETED</span>
                  <p className="text-[#bac9cd]">Weekly redundant backup successful at UTC 02:00.</p>
                </div>
              </div>

              <div className="flex space-x-3 items-start border-b border-[#3b494c]/20 pb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00daf6] mt-1.5 shrink-0"></span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#00daf6] font-bold">SSL CERT RENEWED</span>
                  <p className="text-[#bac9cd]">api.zema-core.io certificate renewed for 12 months.</p>
                </div>
              </div>

              <div className="flex space-x-3 items-start border-b border-[#3b494c]/20 pb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab] mt-1.5 shrink-0"></span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#ffb4ab] font-bold">CDN CACHE INVALIDATED</span>
                  <p className="text-[#bac9cd]">Manual cache flush triggered for /assets/v4/global.*</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Marquee CSS */}
      <style>{`
        @keyframes zemaMarquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee-scroll {
          display: inline-flex;
          white-space: nowrap;
          animation: zemaMarquee 35s linear infinite;
        }
        .animate-marquee-scroll:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* Footer Log Stream Ticker */}
      <footer className="mt-8 h-12 bg-[#0e0e0e] border border-[#3b494c]/30 rounded-xl flex items-center px-4 space-x-6 overflow-hidden font-mono text-xs shrink-0">
        <div className="flex items-center space-x-2 shrink-0 border-r border-[#3b494c]/30 pr-6 font-bold text-[#00daf6]">
          <span className="material-symbols-outlined text-base">terminal</span>
          <span className="tracking-widest uppercase opacity-90">REALTIME_LOGS</span>
        </div>
        <div className="flex-1 overflow-hidden whitespace-nowrap">
          <div className="animate-marquee-scroll flex items-center gap-10 font-mono text-[11px] tracking-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[#00daf6] font-bold">[INFO]</span>
              <span className="text-[#bac9cd] uppercase">AUTH-SERVICE SCALED UP (POD-A21)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#FFD700] font-bold">[WARN]</span>
              <span className="text-[#bac9cd] uppercase">DELAYED ACK FROM EDGE-01 (LHR)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#00daf6] font-bold">[INFO]</span>
              <span className="text-[#bac9cd] uppercase">CACHE FLUSH COMPLETE (VAL-04)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#00daf6] font-bold">[INFO]</span>
              <span className="text-[#bac9cd] uppercase">NEW USER REGISTRATION: @YONAS_M</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#ffb4ab] font-bold">[CRIT]</span>
              <span className="text-[#bac9cd] uppercase">REDIS REPLICATION DELAY DETECTED</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#00daf6] font-bold">[INFO]</span>
              <span className="text-[#bac9cd] uppercase">DEPLOYMENT V4.2.1 READY FOR STAGING</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#00daf6] font-bold">[INFO]</span>
              <span className="text-[#bac9cd] uppercase">CDN PURGE SUCCESSFUL</span>
            </div>
            {/* Loop copy */}
            <div className="flex items-center gap-1.5">
              <span className="text-[#00daf6] font-bold">[INFO]</span>
              <span className="text-[#bac9cd] uppercase">AUTH-SERVICE SCALED UP (POD-A21)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#FFD700] font-bold">[WARN]</span>
              <span className="text-[#bac9cd] uppercase">DELAYED ACK FROM EDGE-01 (LHR)</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
