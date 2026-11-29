import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface SettingsDashboardViewProps {
  onBack?: () => void;
}

export const SettingsDashboardView: React.FC<SettingsDashboardViewProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [dataSaverMode, setDataSaverMode] = useState(true);
  const [cacheEncryption, setCacheEncryption] = useState(true);
  const [streamKbps, setStreamKbps] = useState(128);

  return (
    <div className="space-y-8 animate-fadeIn text-[#e5e2e1] font-sans pb-12">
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

      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <span className="material-symbols-outlined text-[#00daf6]" style={{ fontVariationSettings: "'FILL' 1" }}>
              security
            </span>
            <span className="font-mono text-xs text-[#00daf6] tracking-widest uppercase">System Core</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#e5e2e1] tracking-tight">Zema Console</h1>
          <p className="text-[#bac9cd] text-sm max-w-xl mt-1">
            High-level system orchestrations, security protocols, and infrastructure monitoring for the Ethiopian music ecosystem.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="bg-[#2a2a2a] hover:bg-[#353534] text-[#e5e2e1] px-6 py-3 rounded-xl font-mono text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">cloud_done</span>
            <span>Nodes Active</span>
          </button>
          <button
            type="button"
            className="bg-[#00daf6] hover:scale-105 active:scale-95 text-[#00363e] px-6 py-3 rounded-full font-bold text-xs font-mono uppercase tracking-wider transition-all cursor-pointer shadow-[0_0_20px_rgba(0,218,246,0.3)]"
          >
            Deploy Changes
          </button>
        </div>
      </header>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Super Admin Profile */}
        <section className="md:col-span-4 glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#00daf6]/30 p-1 shrink-0">
              <img
                className="w-full h-full object-cover rounded-full"
                alt="Super Admin"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAgBWESnZFTqk_qOxubal74H-QGLZaK_RvBOv9lKUjOES5yAeZJtW6khgi32aCqGqnFl7nrPC2hMSEMFyt-kbzoV__yQWJpDT7BjF7id9HV4Tndnjxqiad2gfzBd_fjn0JLPsut3qdSDqZvDOmDQ_MtGA1HPS1AOq6jFim8d8bJzHyimdKTzuui_zI_eVXn7LVQmvmlsQBL7bj3mw-iJq055XM-kujVkBtCby-edm9FA9PmqHhJkoIfzuks7Puls2OONersRz4d518"
              />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#e5e2e1]">Super Admin</h2>
              <span className="font-mono text-xs text-[#FFD700] font-bold tracking-wider">ROOT ACCESS</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-1">
              <label className="font-mono text-xs text-[#8e8e8e] uppercase">Email Address</label>
              <div className="text-sm font-medium py-2 border-b border-[#2a2a2a] text-[#e5e2e1]">{user?.email}</div>
            </div>
            <button
              type="button"
              className="w-full py-3 border border-[#2a2a2a] rounded-xl hover:bg-[#2a2a2a] transition-colors flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer text-[#e5e2e1]"
            >
              <span className="material-symbols-outlined text-base">lock_reset</span>
              <span>Reset Root Password</span>
            </button>
          </div>

          <div className="mt-auto pt-6 border-t border-[#2a2a2a]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-[#e5e2e1]">Active Sessions</h3>
              <span className="bg-[#00daf6]/10 text-[#00daf6] px-2 py-0.5 rounded font-mono text-[10px] border border-[#00daf6]/20">
                3 DEVICES
              </span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-[#bac9cd] text-xs">
                <span className="material-symbols-outlined text-base">desktop_windows</span>
                <span>MacBook Pro • Addis Ababa</span>
                <span className="ml-auto w-2 h-2 rounded-full bg-[#00daf6] animate-pulse"></span>
              </div>
              <div className="flex items-center gap-3 text-[#bac9cd] text-xs">
                <span className="material-symbols-outlined text-base">smartphone</span>
                <span>iPhone 15 • London</span>
              </div>
            </div>
          </div>
        </section>

        {/* Revenue Orchestration */}
        <section className="md:col-span-8 glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-[120px] text-[#00daf6]">payments</span>
          </div>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-bold text-[#e5e2e1]">Revenue Orchestration</h2>
              <p className="text-xs text-[#bac9cd]">Monthly recurring revenue (MRR) projection.</p>
            </div>
            <select className="bg-[#2a2a2a] border-none rounded-lg font-mono text-xs text-[#00daf6] focus:ring-1 focus:ring-[#00daf6] outline-none px-3 py-2 cursor-pointer">
              <option>LAST 30 DAYS</option>
              <option>LAST 90 DAYS</option>
              <option>YEAR TO DATE</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a]">
              <div className="text-[#bac9cd] font-mono text-[10px] uppercase mb-1">Net Revenue</div>
              <div className="text-[#00daf6] text-2xl font-extrabold font-mono">ETB 1.2M</div>
              <div className="text-xs text-[#FFD700] mt-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">trending_up</span> +12.4%
              </div>
            </div>
            <div className="p-4 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a]">
              <div className="text-[#bac9cd] font-mono text-[10px] uppercase mb-1">Artist Payouts</div>
              <div className="text-[#e5e2e1] text-2xl font-extrabold font-mono">ETB 420K</div>
              <div className="text-xs text-[#bac9cd] mt-2">Next cycle: Oct 15</div>
            </div>
            <div className="p-4 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a]">
              <div className="text-[#bac9cd] font-mono text-[10px] uppercase mb-1">Infrastructure</div>
              <div className="text-[#e5e2e1] text-2xl font-extrabold font-mono">ETB 85K</div>
              <div className="text-xs text-[#ffb4ab] mt-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">warning</span> High data costs
              </div>
            </div>
          </div>
          <div className="h-48 w-full rounded-xl overflow-hidden relative bg-[#353534]/30 border border-[#2a2a2a]">
            <div className="absolute inset-0 flex items-end px-4 pb-4 gap-2">
              <div className="flex-1 bg-[#00daf6]/20 border-t border-[#00daf6] h-[40%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 border-t border-[#00daf6] h-[65%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 border-t border-[#00daf6] h-[55%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 border-t border-[#00daf6] h-[85%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 border-t border-[#00daf6] h-[75%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 border-t border-[#00daf6] h-[90%] rounded-t-sm"></div>
              <div className="flex-1 bg-[#00daf6]/20 border-t border-[#00daf6] h-[100%] rounded-t-sm"></div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#201f1f] to-transparent opacity-40"></div>
          </div>
        </section>

        {/* Global Library */}
        <section className="md:col-span-5 glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-[#e5e2e1]">Global Library</h2>
            <button type="button" className="p-2 hover:bg-[#2a2a2a] rounded-full transition-colors text-[#bac9cd]">
              <span className="material-symbols-outlined">library_music</span>
            </button>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-3 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a] hover:border-[#00daf6]/50 transition-colors cursor-pointer group">
              <div className="w-12 h-12 bg-[#353534] rounded-lg flex items-center justify-center text-[#00daf6]">
                <span className="material-symbols-outlined">artist</span>
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm text-[#e5e2e1]">Artist Verification</div>
                <div className="font-mono text-[10px] text-[#bac9cd]">14 PENDING APPLICATIONS</div>
              </div>
              <span className="material-symbols-outlined text-[#bac9cd] group-hover:translate-x-1 transition-transform">chevron_right</span>
            </div>
            <div className="flex items-center gap-4 p-3 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a] hover:border-[#00daf6]/50 transition-colors cursor-pointer group">
              <div className="w-12 h-12 bg-[#353534] rounded-lg flex items-center justify-center text-[#FFD700]">
                <span className="material-symbols-outlined">campaign</span>
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm text-[#e5e2e1]">Promotional Banner</div>
                <div className="font-mono text-[10px] text-[#bac9cd]">2 ACTIVE CAMPAIGNS</div>
              </div>
              <span className="material-symbols-outlined text-[#bac9cd] group-hover:translate-x-1 transition-transform">chevron_right</span>
            </div>
            <div className="flex items-center gap-4 p-3 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a] hover:border-[#00daf6]/50 transition-colors cursor-pointer group">
              <div className="w-12 h-12 bg-[#353534] rounded-lg flex items-center justify-center text-[#00daf6]">
                <span className="material-symbols-outlined">assessment</span>
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm text-[#e5e2e1]">Content Reports</div>
                <div className="font-mono text-[10px] text-[#bac9cd]">3 FLAG INCIDENTS</div>
              </div>
              <span className="material-symbols-outlined text-[#bac9cd] group-hover:translate-x-1 transition-transform">chevron_right</span>
            </div>
          </div>
        </section>

        {/* Edge Config */}
        <section className="md:col-span-7 glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-[#FFD700]">dns</span>
            <h2 className="text-xl font-bold text-[#e5e2e1]">Edge Config</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a]">
                <div className="flex flex-col">
                  <span className="font-bold text-sm text-[#e5e2e1]">Data Saver Mode</span>
                  <span className="font-mono text-[10px] text-[#bac9cd]">LOW BANDWIDTH FIRST</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDataSaverMode(!dataSaverMode)}
                  className={`w-12 h-6 rounded-full relative p-1 transition-colors cursor-pointer ${
                    dataSaverMode ? 'bg-[#00daf6]' : 'bg-[#353534]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 bg-[#00363e] rounded-full absolute top-1 transition-all ${
                      dataSaverMode ? 'right-1' : 'left-1'
                    }`}
                  ></div>
                </button>
              </div>
              <div className="flex items-center justify-between p-4 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a]">
                <div className="flex flex-col">
                  <span className="font-bold text-sm text-[#e5e2e1]">Cache Encryption</span>
                  <span className="font-mono text-[10px] text-[#bac9cd]">AES-256 ENABLED</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCacheEncryption(!cacheEncryption)}
                  className={`w-12 h-6 rounded-full relative p-1 transition-colors cursor-pointer ${
                    cacheEncryption ? 'bg-[#00daf6]' : 'bg-[#353534]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 bg-[#00363e] rounded-full absolute top-1 transition-all ${
                      cacheEncryption ? 'right-1' : 'left-1'
                    }`}
                  ></div>
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase">Stream Limit (kbps)</label>
                <input
                  min="64"
                  max="320"
                  className="w-full accent-[#00daf6] cursor-pointer"
                  type="range"
                  value={streamKbps}
                  onChange={(e) => setStreamKbps(Number(e.target.value))}
                />
                <div className="flex justify-between text-[10px] font-mono text-[#bac9cd]">
                  <span>64 KBPS</span>
                  <span className="text-[#00daf6] font-bold">OPTIMIZED: {streamKbps} KBPS</span>
                  <span>320 KBPS</span>
                </div>
              </div>
              <div className="flex flex-col gap-2 mt-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase">Node Distribution</label>
                <div className="flex gap-2 font-mono text-xs">
                  <span className="px-3 py-1 bg-[#00daf6] text-[#005b68] font-bold rounded-full">ADDIS</span>
                  <span className="px-3 py-1 bg-[#353534] text-[#bac9cd] rounded-full">NAIROBI</span>
                  <span className="px-3 py-1 bg-[#353534] text-[#bac9cd] rounded-full">FRANKFURT</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security Firehose */}
        <section className="md:col-span-8 glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-[#2a2a2a] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[#ffb4ab]">security</span>
              <h2 className="text-xl font-bold text-[#e5e2e1]">Security Firehose</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00daf6] animate-pulse"></span>
              <span className="font-mono text-xs text-[#00daf6] uppercase">Live Monitoring</span>
            </div>
          </div>
          <div className="p-0 max-h-[260px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead className="sticky top-0 bg-[#2a2a2a] backdrop-blur-md z-10">
                <tr className="border-b border-[#3b494c]/30 text-[#bac9cd]">
                  <th className="p-4 uppercase">Timestamp</th>
                  <th className="p-4 uppercase">Event</th>
                  <th className="p-4 uppercase">Origin</th>
                  <th className="p-4 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2a2a2a]/30 text-[#e5e2e1]">
                <tr className="hover:bg-[#2a2a2a]/50 transition-colors">
                  <td className="p-4 font-mono">14:22:01.32</td>
                  <td className="p-4">Brute force mitigation (IP: 192.168.1.1)</td>
                  <td className="p-4 text-[#bac9cd]">Diredawa, ET</td>
                  <td className="p-4"><span className="text-[#00daf6] font-bold">QUARANTINED</span></td>
                </tr>
                <tr className="hover:bg-[#2a2a2a]/50 transition-colors">
                  <td className="p-4 font-mono">14:21:45.90</td>
                  <td className="p-4">API Key Refresh: Content-Service-04</td>
                  <td className="p-4 text-[#bac9cd]">Internal Cluster</td>
                  <td className="p-4"><span className="text-[#bac9cd]">SUCCESS</span></td>
                </tr>
                <tr className="hover:bg-[#2a2a2a]/50 transition-colors">
                  <td className="p-4 font-mono">14:20:12.11</td>
                  <td className="p-4">Unexpected traffic spike (CDN-Edge)</td>
                  <td className="p-4 text-[#bac9cd]">London, UK</td>
                  <td className="p-4"><span className="text-[#FFD700] font-bold">MONITORING</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Infrastructure */}
        <section className="md:col-span-4 glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col gap-6 relative overflow-hidden">
          <div className="relative z-10 space-y-4">
            <h2 className="text-xl font-bold text-[#e5e2e1]">Infrastructure</h2>
            <div className="space-y-4 font-mono text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>CPU LOAD</span>
                  <span className="text-[#00daf6]">24%</span>
                </div>
                <div className="w-full h-1.5 bg-[#353534] rounded-full overflow-hidden">
                  <div className="h-full bg-[#00daf6]" style={{ width: '24%' }}></div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>MEMORY</span>
                  <span className="text-[#00daf6]">8.2 / 32 GB</span>
                </div>
                <div className="w-full h-1.5 bg-[#353534] rounded-full overflow-hidden">
                  <div className="h-full bg-[#00daf6]" style={{ width: '38%' }}></div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>STORAGE (SSD)</span>
                  <span className="text-[#FFD700] font-bold">92% FULL</span>
                </div>
                <div className="w-full h-1.5 bg-[#353534] rounded-full overflow-hidden">
                  <div className="h-full bg-[#FFD700]" style={{ width: '92%' }}></div>
                </div>
              </div>
            </div>
            <div className="p-4 bg-[#93000a]/20 border border-[#ffb4ab]/30 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-[#ffb4ab]">
                <span className="material-symbols-outlined text-lg">warning</span>
                <span className="font-bold text-xs uppercase">Storage Critical</span>
              </div>
              <p className="text-[11px] text-[#ffdad6]">Media storage node (eth-west-01) is approaching capacity. Initiate cleanup or expand volume.</p>
              <button type="button" className="mt-2 w-full py-2 bg-[#ffb4ab] text-[#690005] rounded-lg font-mono text-xs uppercase font-bold hover:bg-[#ffb4ab]/90 transition-colors cursor-pointer">
                Expand Storage
              </button>
            </div>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="md:col-span-12 glass-panel p-6 rounded-2xl bg-[#93000a]/10 border border-[#ffb4ab]/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#ffb4ab]">Danger Zone</h2>
              <p className="text-xs text-[#bac9cd]">Irreversible actions that affect the entire Zema platform ecosystem.</p>
            </div>
            <div className="flex flex-wrap gap-3 font-mono text-xs">
              <button type="button" className="px-6 py-3 border border-[#ffb4ab]/50 text-[#ffb4ab] hover:bg-[#ffb4ab]/10 rounded-xl transition-all uppercase cursor-pointer font-bold">
                Flush All Caches
              </button>
              <button type="button" className="px-6 py-3 bg-[#ffb4ab] text-[#690005] hover:scale-105 active:scale-95 rounded-xl transition-all uppercase font-bold cursor-pointer">
                Reset Production DB
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="mt-8 pt-6 border-t border-[#2a2a2a] flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-mono text-[#bac9cd]">
        <div className="flex items-center gap-2">
          <span className="text-[#00daf6] font-bold text-sm">Zema Admin</span>
          <span>v.2.4.0-build.882</span>
        </div>
        <div className="flex gap-6 uppercase">
          <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">DOCUMENTATION</button>
          <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">SUPPORT</button>
          <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">API REF</button>
        </div>
        <div>© 2026 ZEMA MUSIC HUB. ADDIS ABABA, ETHIOPIA.</div>
      </footer>
    </div>
  );
};
