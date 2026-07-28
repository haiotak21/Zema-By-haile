import React, { useState } from 'react';

interface AnalyticsDashboardViewProps {
  onBack?: () => void;
}

export const AnalyticsDashboardView: React.FC<AnalyticsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="space-y-8 animate-fadeIn text-[#e5e2e1] font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#2a2a2a]">
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-2 hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Dashboard</span>
            </button>
          )}
          <span className="font-mono text-xs text-[#FFD700] uppercase font-bold tracking-widest">
            System Intelligence
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1] mt-1">
            Analytics Dashboard
          </h1>
        </div>

        <div className="flex gap-4 font-mono text-xs uppercase font-bold">
          <button
            type="button"
            onClick={() => showToast('Exporting Analytics Data to CSV...')}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#3b494c]/40 hover:border-[#00daf6] transition-all text-[#e5e2e1] bg-[#1c1b1b] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>EXPORT CSV</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('Generating System Analytics PDF Report...')}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold hover:scale-105 transition-all cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.3)] active:scale-95"
          >
            <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
            <span>GENERATE REPORT</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden group hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <span className="material-symbols-outlined text-[#00daf6] p-2 bg-[#00daf6]/10 rounded-xl">
              group
            </span>
            <span className="font-mono text-xs text-emerald-400 font-bold flex items-center gap-1">
              +12.4% <span className="material-symbols-outlined text-xs">trending_up</span>
            </span>
          </div>
          <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold mb-1">DAU / MAU Ratio</p>
          <h3 className="text-3xl font-bold text-[#e5e2e1]">42.8%</h3>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#00daf6]/30 to-transparent"></div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden group hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <span className="material-symbols-outlined text-[#FFD700] p-2 bg-[#FFD700]/10 rounded-xl">
              play_circle
            </span>
            <span className="font-mono text-xs text-emerald-400 font-bold flex items-center gap-1">
              +8.1% <span className="material-symbols-outlined text-xs">trending_up</span>
            </span>
          </div>
          <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold mb-1">Total Streams</p>
          <h3 className="text-3xl font-bold text-[#e5e2e1]">1.24M</h3>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#FFD700]/30 to-transparent"></div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden group hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <span className="material-symbols-outlined text-[#a2efff] p-2 bg-[#a2efff]/10 rounded-xl">
              history_edu
            </span>
            <span className="font-mono text-xs text-[#ffb4ab] font-bold flex items-center gap-1">
              -2.1% <span className="material-symbols-outlined text-xs">trending_down</span>
            </span>
          </div>
          <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold mb-1">Avg. Session</p>
          <h3 className="text-3xl font-bold text-[#e5e2e1]">18m 4s</h3>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#a2efff]/30 to-transparent"></div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden group hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <span className="material-symbols-outlined text-[#00daf6] p-2 bg-[#00daf6]/10 rounded-xl">
              bolt
            </span>
            <span className="font-mono text-xs text-emerald-400 font-bold flex items-center gap-1">
              +156 <span className="material-symbols-outlined text-xs">expand_less</span>
            </span>
          </div>
          <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold mb-1">Active Premium</p>
          <h3 className="text-3xl font-bold text-[#e5e2e1]">14.2K</h3>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#00daf6]/30 to-transparent"></div>
        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Streaming Activity Graph */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <h4 className="text-xl font-bold text-[#e5e2e1]">Streaming Activity (7 Days)</h4>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="w-3 h-3 rounded-full bg-[#00daf6]"></span>
              <span className="text-[#bac9cd]">LATEST</span>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3 h-56 pt-8">
            <div className="flex flex-col items-center gap-2 flex-1 group">
              <div className="w-full bg-[#00daf6]/20 rounded-t-xl relative group-hover:bg-[#00daf6]/40 transition-colors" style={{ height: '45%' }}>
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#353534] px-2 py-0.5 rounded text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  124K
                </div>
              </div>
              <span className="font-mono text-xs text-[#bac9cd] font-bold">MON</span>
            </div>

            <div className="flex flex-col items-center gap-2 flex-1 group">
              <div className="w-full bg-[#00daf6]/20 rounded-t-xl relative group-hover:bg-[#00daf6]/40 transition-colors" style={{ height: '65%' }}>
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#353534] px-2 py-0.5 rounded text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  189K
                </div>
              </div>
              <span className="font-mono text-xs text-[#bac9cd] font-bold">TUE</span>
            </div>

            <div className="flex flex-col items-center gap-2 flex-1 group">
              <div className="w-full bg-[#00daf6]/40 rounded-t-xl relative group-hover:bg-[#00daf6]/60 transition-colors" style={{ height: '55%' }}>
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#353534] px-2 py-0.5 rounded text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  156K
                </div>
              </div>
              <span className="font-mono text-xs text-[#bac9cd] font-bold">WED</span>
            </div>

            <div className="flex flex-col items-center gap-2 flex-1 group">
              <div className="w-full bg-[#00daf6]/20 rounded-t-xl relative group-hover:bg-[#00daf6]/40 transition-colors" style={{ height: '85%' }}>
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#353534] px-2 py-0.5 rounded text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  212K
                </div>
              </div>
              <span className="font-mono text-xs text-[#bac9cd] font-bold">THU</span>
            </div>

            <div className="flex flex-col items-center gap-2 flex-1 group">
              <div className="w-full bg-[#00daf6]/60 rounded-t-xl relative group-hover:bg-[#00daf6]/80 transition-colors" style={{ height: '95%' }}>
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#353534] px-2 py-0.5 rounded text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  245K
                </div>
              </div>
              <span className="font-mono text-xs text-[#bac9cd] font-bold">FRI</span>
            </div>

            <div className="flex flex-col items-center gap-2 flex-1 group">
              <div className="w-full bg-[#00daf6]/30 rounded-t-xl relative group-hover:bg-[#00daf6]/50 transition-colors" style={{ height: '70%' }}>
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#353534] px-2 py-0.5 rounded text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  198K
                </div>
              </div>
              <span className="font-mono text-xs text-[#bac9cd] font-bold">SAT</span>
            </div>

            <div className="flex flex-col items-center gap-2 flex-1 group">
              <div className="w-full bg-[#00daf6]/20 rounded-t-xl relative group-hover:bg-[#00daf6]/40 transition-colors" style={{ height: '50%' }}>
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#353534] px-2 py-0.5 rounded text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  142K
                </div>
              </div>
              <span className="font-mono text-xs text-[#bac9cd] font-bold">SUN</span>
            </div>
          </div>
        </div>

        {/* Geographic Hubs Breakdown */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
          <h4 className="text-xl font-bold text-[#e5e2e1] mb-4">Geographic Hubs</h4>

          <div className="flex-1 space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between items-center font-mono text-xs">
                <span className="text-[#e5e2e1] font-bold">Addis Ababa</span>
                <span className="text-[#00daf6] font-bold">68%</span>
              </div>
              <div className="h-2 w-full bg-[#353534] rounded-full overflow-hidden">
                <div className="h-full bg-[#00daf6] w-[68%] rounded-full"></div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center font-mono text-xs">
                <span className="text-[#e5e2e1] font-bold">Dire Dawa</span>
                <span className="text-[#00daf6] font-bold">14%</span>
              </div>
              <div className="h-2 w-full bg-[#353534] rounded-full overflow-hidden">
                <div className="h-full bg-[#00daf6]/70 w-[14%] rounded-full"></div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center font-mono text-xs">
                <span className="text-[#e5e2e1] font-bold">Adama</span>
                <span className="text-[#00daf6] font-bold">9%</span>
              </div>
              <div className="h-2 w-full bg-[#353534] rounded-full overflow-hidden">
                <div className="h-full bg-[#00daf6]/50 w-[9%] rounded-full"></div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center font-mono text-xs">
                <span className="text-[#e5e2e1] font-bold">Bahir Dar</span>
                <span className="text-[#00daf6] font-bold">5%</span>
              </div>
              <div className="h-2 w-full bg-[#353534] rounded-full overflow-hidden">
                <div className="h-full bg-[#00daf6]/30 w-[5%] rounded-full"></div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#3b494c]/20">
            <p className="text-xs text-[#bac9cd] leading-relaxed">
              Connectivity analysis shows 12% increase in regional traffic following the latest data-saver optimization patch.
            </p>
          </div>
        </div>
      </div>

      {/* Trending Artists Table & Network Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trending Artists Table */}
        <div className="lg:col-span-2 glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#3b494c]/20 flex justify-between items-center bg-[#1c1b1b]/50">
            <h4 className="text-lg font-bold text-[#e5e2e1]">Trending Artists</h4>
            <button
              type="button"
              onClick={() => showToast('Opening complete trending artists leaderboard...')}
              className="text-[#00daf6] font-mono text-xs font-bold hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-sans">
              <thead>
                <tr className="bg-[#1c1b1b]/30 font-mono text-xs text-[#bac9cd] uppercase">
                  <th className="px-6 py-3 font-bold">Artist</th>
                  <th className="px-6 py-3 font-bold text-center">Plays</th>
                  <th className="px-6 py-3 font-bold text-center">Trend</th>
                  <th className="px-6 py-3 font-bold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                <tr className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <img
                      className="w-10 h-10 rounded-xl object-cover border border-[#3b494c]/20"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuCKnLxGw1gw7J2qSVtzYTibh83lw0Z9_i2npYPw6rD3v0Hy6xfR_cuuAdeijpikxjnRLI8BVos2sp1Lvd32MhtMv_p1wHd2Ktr1Nox-2HH26ZDvSOIQJj_FCN1HErnyMM-ZcPSGGt7jDN0bfLp_hDSyesvxtIICP9jqDltJDcwn7HMUvrVDo70kSdGh1q7UGO0Llz3TNw3D4KRRbT7U01LJetMvPSCVC1QuFt4mK3f7LE7ChZq9oaz_KBJytePLYp-ri4JNV-b6_zg"
                      alt="Mulatu Astatke"
                    />
                    <div>
                      <p className="font-bold text-[#e5e2e1]">Mulatu Astatke</p>
                      <p className="text-xs text-[#bac9cd]">Ethio-Jazz</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center font-mono text-xs">458,203</td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-emerald-400 material-symbols-outlined">trending_up</span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs font-bold text-[#00daf6]">
                    ETB 2.4M
                  </td>
                </tr>

                <tr className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <img
                      className="w-10 h-10 rounded-xl object-cover border border-[#3b494c]/20"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuA20JmkBfcwTrwPX8gSQAZAgUA0yOrH6ZJMNakjNy1aPJcU4RRpTggd-AJVruDgZ9XWIiDNN_9_xgBa9X4dLN7zgoJXYlVZVALxA85YHEMB-XhFatgoRKdxN-c1YlKbU8TBumD_3XgFCN-CvqnuzFAOe2D_j7wZwMSixyoENDAB4cVlPu8q18XZ1hHwKQO6kuGiXq3_etgO74y6PY8_6Xy-Nzp_7VFPzZ8-mEK0VcnJ326d3TWenltymK6xMga4_pRNyp4AcRZ2wE8"
                      alt="Betty G"
                    />
                    <div>
                      <p className="font-bold text-[#e5e2e1]">Betty G</p>
                      <p className="text-xs text-[#bac9cd]">Modern Pop</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center font-mono text-xs">312,944</td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-emerald-400 material-symbols-outlined">trending_up</span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs font-bold text-[#00daf6]">
                    ETB 1.8M
                  </td>
                </tr>

                <tr className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <img
                      className="w-10 h-10 rounded-xl object-cover border border-[#3b494c]/20"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuDgYbZ2-F3GrIC8zLdF-pbMmsn_sMq1I6QVutu6YeSAV88bAg8gP0n6ju1DxttFJgPlfe67SnRqa36-swxHvggSdPvt7UHV0s0XKmF-UQnJ6AlIlpFUfjuWYtGtLL49ef69_lPt6nt1mLHSBgd4j2Ez99pAdLb8IBD1czNiPLE01e82R2iKQAf3JUzwgEQp_nl6UO47VWVMQhr9z8NSQkhApwYPu81flbH9LVbUVfMZX97TEuA421mNnHZrCzJ79bti9KepAz1jguc"
                      alt="Teddy Afro"
                    />
                    <div>
                      <p className="font-bold text-[#e5e2e1]">Teddy Afro</p>
                      <p className="text-xs text-[#bac9cd]">Classic / Pop</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center font-mono text-xs">298,105</td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-[#bac9cd] material-symbols-outlined">horizontal_rule</span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs font-bold text-[#00daf6]">
                    ETB 1.5M
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Region Map Visualization */}
        <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col h-[280px]">
          <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50">
            <h4 className="text-lg font-bold text-[#e5e2e1]">Network Map</h4>
            <p className="font-mono text-[10px] text-[#bac9cd] uppercase">Ethiopia Distribution</p>
          </div>
          <div className="flex-1 relative bg-[#0e0e0e] overflow-hidden">
            <img
              className="w-full h-full object-cover opacity-40 grayscale contrast-125"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDuWL9C3thR6tyWDEkp4VV8Z2cb5zKJd5eRNJJd7CP1t_B1SYRoqGDKtsifTEjHbdSmeUmPje6nXP7xVvAkx1tLxrPdc-0qd4Vb4HPqIhh-5BJs_Qy7ts-ysSj_nuAhOR79yKz6Es0bfWga-NNDLeEFvXK967DWhpoZ0nJMm_-OY7yIFyeg2JDwG06xlJ_uEKRf3LdynmJaOLF6whysT9vqhFmMyZJVexFKBZ2ZsLfiN2kjmkSHgGqZm3Wz4jlTeGay2GX98a0C2II"
              alt="Ethiopia Distribution Map"
            />

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="relative">
                <div className="absolute inset-0 bg-[#00daf6] rounded-full animate-ping opacity-75"></div>
                <div className="relative w-4 h-4 bg-[#00daf6] rounded-full shadow-[0_0_15px_rgba(0,218,246,0.8)]"></div>
              </div>
            </div>

            <div className="absolute bottom-4 left-4 p-2 bg-[#201f1f]/80 backdrop-blur-md rounded-lg border border-[#3b494c]/30 font-mono text-[10px]">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-[#00daf6]"></span>
                <span className="text-[#e5e2e1]">High Density</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#00daf6]/40"></span>
                <span className="text-[#bac9cd]">Low Density</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
