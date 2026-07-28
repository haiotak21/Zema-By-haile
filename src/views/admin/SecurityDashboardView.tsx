import React, { useState } from 'react';

interface SecurityDashboardViewProps {
  onBack?: () => void;
}

export const SecurityDashboardView: React.FC<SecurityDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [ipInput, setIpInput] = useState('');
  const [whitelistedIps, setWhitelistedIps] = useState<string[]>([
    '197.156.74.0/24',
    '41.222.1.0/24',
    '10.0.4.0/16',
  ]);
  const [require2FA, setRequire2FA] = useState(true);
  const [autoLock, setAutoLock] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleAddIp = (e: React.FormEvent) => {
    e.preventDefault();
    if (ipInput.trim() && !whitelistedIps.includes(ipInput.trim())) {
      setWhitelistedIps((prev) => [...prev, ipInput.trim()]);
      showToast(`IP range ${ipInput.trim()} added to whitelist`);
      setIpInput('');
    }
  };

  const handleDeleteIp = (ip: string) => {
    setWhitelistedIps((prev) => prev.filter((item) => item !== ip));
    showToast(`IP range ${ip} removed from whitelist`);
  };

  const auditLogs = [
    {
      timestamp: '2026-07-27 14:22:10',
      adminId: 'ADM-7742',
      action: 'REVOKE_CONTENT_LICENSE',
      target: 'Album: "Tizita Vol 1"',
      result: 'SUCCESS',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    },
    {
      timestamp: '2026-07-27 14:20:05',
      adminId: 'ADM-1029',
      action: 'UPDATE_SUBSCRIPTION_PLAN',
      target: 'User: @tesfaye_m',
      result: 'SUCCESS',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    },
    {
      timestamp: '2026-07-27 14:18:55',
      adminId: 'SYS-AUTH',
      action: 'FAILED_LOGIN_LIMIT',
      target: 'IP: 192.168.1.1',
      result: 'BLOCKED',
      badgeClass: 'bg-[#93000a]/20 text-[#ffb4ab] border-[#ffb4ab]/30',
    },
    {
      timestamp: '2026-07-27 14:15:30',
      adminId: 'ADM-7742',
      action: 'BYPASS_GEO_BLOCK',
      target: 'Region: NA (Dev-Override)',
      result: 'WARNING',
      badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    },
    {
      timestamp: '2026-07-27 13:58:12',
      adminId: 'ADM-2291',
      action: 'EXPORT_FINANCIAL_LOG',
      target: 'Range: Oct-2026',
      result: 'SUCCESS',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    },
  ];

  const filteredLogs = auditLogs.filter(
    (log) =>
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.adminId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.target.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[60] bg-[#0b0b0b] overflow-y-auto text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6] selection:text-[#0b0b0b] p-6 md:p-8 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1600px] mx-auto space-y-8">
        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-4 border-b border-[#2a2a2a]">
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
            <div className="flex items-center gap-2 text-[#00daf6] mb-1">
              <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                security
              </span>
              <span className="font-mono text-xs uppercase tracking-widest font-bold">
                System Integrity Unit
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1]">
              Security & Audit Log
            </h1>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end font-mono">
              <span className="text-[#bac9cd] text-[10px] uppercase font-bold">SYSTEM UPTIME</span>
              <span className="text-[#00daf6] text-xl font-bold tracking-tight">99.998%</span>
            </div>
            <button
              type="button"
              onClick={() => showToast('Full System Vulnerability & Integrity Scan Initialized...')}
              className="bg-[#00daf6] text-[#00363e] font-mono text-xs uppercase font-bold py-3 px-6 rounded-full flex items-center gap-2 hover:scale-105 transition-transform cursor-pointer shadow-[0_0_20px_rgba(0,218,246,0.3)] active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">shield_with_heart</span>
              <span>RUN FULL SCAN</span>
            </button>
          </div>
        </header>

        {/* Main Bento Grid */}
        <main className="grid grid-cols-12 gap-6">
          {/* Security Health Bento */}
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
            {/* Last Breach Scan */}
            <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between h-48 relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-[#bac9cd] font-mono text-xs uppercase font-bold mb-4 tracking-widest">
                  Last Breach Scan
                </h3>
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-[#00daf6]/10 rounded-full border border-[#00daf6]/20">
                    <span className="material-symbols-outlined text-[#00daf6] text-4xl">verified_user</span>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[#e5e2e1]">System Secure</p>
                    <p className="text-xs text-[#bac9cd]">Completed: 14 mins ago</p>
                  </div>
                </div>
              </div>
              <div className="absolute -right-4 -bottom-4 opacity-10 pointer-events-none">
                <span className="material-symbols-outlined text-[120px] text-[#00daf6]">gpp_good</span>
              </div>
            </div>

            {/* Failed Login Trends */}
            <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex-1 flex flex-col justify-between">
              <h3 className="text-[#bac9cd] font-mono text-xs uppercase font-bold mb-6 tracking-widest">
                Failed Login Attempts (24h)
              </h3>
              <div className="flex-1 flex items-end gap-2 px-2 h-32">
                <div className="flex-1 bg-[#2a2a2a] h-12 rounded-t hover:bg-[#00daf6]/40 transition-colors cursor-help group relative">
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#131313] px-2 py-1 rounded text-[10px] font-mono hidden group-hover:block border border-[#3b494c]/30">
                    12
                  </div>
                </div>
                <div className="flex-1 bg-[#2a2a2a] h-16 rounded-t hover:bg-[#00daf6]/40 transition-colors cursor-help group relative"></div>
                <div className="flex-1 bg-[#2a2a2a] h-24 rounded-t hover:bg-[#00daf6]/40 transition-colors cursor-help group relative"></div>
                <div className="flex-1 bg-[#ffb4ab]/40 h-32 rounded-t hover:bg-[#ffb4ab] transition-colors cursor-help group relative">
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#131313] text-[#ffb4ab] font-bold px-2 py-1 rounded text-[10px] font-mono hidden group-hover:block border border-[#ffb4ab]/30 whitespace-nowrap">
                    84 (Spike)
                  </div>
                </div>
                <div className="flex-1 bg-[#2a2a2a] h-20 rounded-t hover:bg-[#00daf6]/40 transition-colors cursor-help group relative"></div>
                <div className="flex-1 bg-[#00daf6]/20 h-10 rounded-t hover:bg-[#00daf6]/40 transition-colors cursor-help group relative"></div>
                <div className="flex-1 bg-[#00daf6]/20 h-14 rounded-t hover:bg-[#00daf6]/40 transition-colors cursor-help group relative"></div>
              </div>
              <div className="flex justify-between mt-4 text-[10px] text-[#bac9cd] font-mono uppercase tracking-widest">
                <span>00:00</span>
                <span>12:00</span>
                <span>23:59</span>
              </div>
            </div>
          </div>

          {/* Active Sessions & Map */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
            <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 h-full flex flex-col min-h-[380px]">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-xl font-bold text-[#e5e2e1]">Active Admin Sessions</h3>
                  <p className="text-xs text-[#bac9cd]">Real-time geographic distribution of logged-in supervisors.</p>
                </div>
                <span className="flex items-center gap-1.5 text-[10px] font-mono bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 px-3 py-1 rounded-full uppercase font-bold">
                  <span className="w-1.5 h-1.5 bg-[#00daf6] rounded-full animate-pulse"></span> 4 Active
                </span>
              </div>

              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Map Graphic */}
                <div className="rounded-xl overflow-hidden relative border border-[#3b494c]/30 h-64 lg:h-auto">
                  <div className="absolute top-4 left-4 z-20 flex flex-col gap-2 font-mono text-[10px]">
                    <div className="bg-[#131313]/90 backdrop-blur px-3 py-1.5 rounded-lg border border-[#3b494c]/30 flex items-center gap-2 text-[#e5e2e1]">
                      <span className="material-symbols-outlined text-[#00daf6] text-sm">location_on</span>
                      ADDIS ABABA, ET (3)
                    </div>
                    <div className="bg-[#131313]/90 backdrop-blur px-3 py-1.5 rounded-lg border border-[#3b494c]/30 flex items-center gap-2 text-[#e5e2e1]">
                      <span className="material-symbols-outlined text-[#FFD700] text-sm">location_on</span>
                      NAIROBI, KE (1)
                    </div>
                  </div>
                  <img
                    className="w-full h-full object-cover grayscale contrast-125 brightness-75 opacity-70"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCZ8udGxvv4Z9MJ_YdgX-wpAxutIKXlV3QDy7Fz6Bd1JPPFHZHzdx__dq5F5utUuW9vSmuHb8zc2MzyuJaxaYGnn4JtIhUfnOU1lzq9Uxhq_-UeHcdo0uLZ3tNiyFL5AxSp6i_IEJtWMg_ktMpKHSOU86A8dh-Z7xjQ0iKm8Z9bIHLPhWFcGdomlBEN8jc7q4b7Vgs3rxjpp0502P-Yvdu6Ao_VmcvM8h8-1ZK2SPoN_n-DAptl3oP5BPvHBwyI76sjodMlyCdYoRs"
                    alt="Active Sessions Map"
                  />
                </div>

                {/* Session List */}
                <div className="flex flex-col gap-2 overflow-y-auto max-h-[260px] pr-1">
                  <div className="p-3 bg-[#2a2a2a] rounded-xl border border-[#3b494c]/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#00daf6]/20 flex items-center justify-center text-[#00daf6] font-bold text-xs font-mono">
                        AA
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#e5e2e1]">Abel.A (Root)</p>
                        <p className="text-[10px] text-[#bac9cd] font-mono">IP: 197.156.74.201</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#00daf6] font-mono font-bold uppercase">Current Device</span>
                  </div>

                  <div className="p-3 bg-[#201f1f]/40 hover:bg-[#2a2a2a] rounded-xl border border-[#3b494c]/20 transition-colors flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#353534] flex items-center justify-center text-[#bac9cd] font-bold text-xs font-mono">
                        MT
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#e5e2e1]">Meklit.T (Content Manager)</p>
                        <p className="text-[10px] text-[#bac9cd] font-mono">IP: 41.222.1.55</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#bac9cd] font-mono">2h 15m ago</span>
                  </div>

                  <div className="p-3 bg-[#201f1f]/40 hover:bg-[#2a2a2a] rounded-xl border border-[#3b494c]/20 transition-colors flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#353534] flex items-center justify-center text-[#bac9cd] font-bold text-xs font-mono">
                        SK
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#e5e2e1]">Samuel.K (Support)</p>
                        <p className="text-[10px] text-[#bac9cd] font-mono">IP: 102.68.12.19</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#bac9cd] font-mono">14m ago</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Real-time Audit Trail */}
          <div className="col-span-12 lg:col-span-8">
            <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col h-full">
              <div className="p-4 border-b border-[#3b494c]/20 flex justify-between items-center bg-[#1c1b1b]/50">
                <h3 className="text-lg font-bold text-[#e5e2e1] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00daf6]">list_alt</span>
                  Real-time Audit Trail
                </h3>

                <div className="flex items-center gap-3">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#bac9cd] text-[18px]">
                      search
                    </span>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter actions..."
                      className="bg-[#1c1b1b] border border-[#3b494c]/30 rounded-full pl-9 pr-4 py-1.5 text-xs focus:ring-1 focus:ring-[#00daf6] focus:border-[#00daf6] outline-none w-48 text-[#e5e2e1] font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast('Exporting Real-time Audit Trail CSV...')}
                    className="p-1.5 text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">download</span>
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto max-h-[360px]">
                <table className="w-full text-left font-sans">
                  <thead className="bg-[#1c1b1b]/80 sticky top-0 backdrop-blur z-10">
                    <tr className="font-mono text-xs text-[#bac9cd] uppercase border-b border-[#3b494c]/20">
                      <th className="p-4 font-bold">Timestamp</th>
                      <th className="p-4 font-bold">Admin ID</th>
                      <th className="p-4 font-bold">Action Type</th>
                      <th className="p-4 font-bold">Target Entity</th>
                      <th className="p-4 font-bold">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3b494c]/10 text-xs">
                    {filteredLogs.map((log, idx) => (
                      <tr key={idx} className="hover:bg-white/5 transition-colors">
                        <td className="p-4 font-mono text-[#bac9cd]">{log.timestamp}</td>
                        <td className="p-4 font-mono font-bold text-[#00daf6]">{log.adminId}</td>
                        <td className="p-4 font-mono text-[#e5e2e1]">{log.action}</td>
                        <td className="p-4 text-[#bac9cd]">{log.target}</td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase border ${log.badgeClass}`}
                          >
                            {log.result}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Access Control (Global IP Whitelist) */}
          <div className="col-span-12 lg:col-span-4">
            <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 h-full flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#e5e2e1] mb-1">Access Control</h3>
                <p className="text-xs text-[#bac9cd] mb-6">Manage global IP whitelisting for supervisor access.</p>

                <form onSubmit={handleAddIp} className="mb-6">
                  <label className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold mb-1 block">
                    Whitelist New Address
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ipInput}
                      onChange={(e) => setIpInput(e.target.value)}
                      placeholder="e.g. 197.156.74.0/24"
                      className="flex-1 bg-[#1c1b1b] border border-[#3b494c]/30 rounded-xl px-4 py-2 text-xs font-mono focus:border-[#00daf6] outline-none text-[#e5e2e1]"
                    />
                    <button
                      type="submit"
                      className="bg-[#2a2a2a] border border-[#3b494c]/30 p-2 rounded-xl hover:border-[#00daf6] hover:text-[#00daf6] transition-colors cursor-pointer text-[#e5e2e1]"
                    >
                      <span className="material-symbols-outlined text-[20px]">add</span>
                    </button>
                  </div>
                </form>

                <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                  {whitelistedIps.map((ip) => (
                    <div
                      key={ip}
                      className="flex items-center justify-between p-3 bg-[#1c1b1b] rounded-xl border border-[#3b494c]/20 group"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="material-symbols-outlined text-emerald-400 text-sm"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          public
                        </span>
                        <span className="text-xs font-mono font-bold text-[#e5e2e1]">{ip}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteIp(ip)}
                        className="text-[#ffb4ab] p-1 hover:bg-[#93000a]/20 rounded transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#3b494c]/20 space-y-3 font-sans text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#e5e2e1]">Require 2FA for all admins</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRequire2FA(!require2FA);
                      showToast(`2FA Requirement ${!require2FA ? 'Enabled' : 'Disabled'}`);
                    }}
                    className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer border ${require2FA ? 'bg-[#00daf6]/20 border-[#00daf6]/30' : 'bg-[#2a2a2a] border-[#3b494c]/30'
                      }`}
                  >
                    <div
                      className={`w-3 h-3 rounded-full absolute top-1/2 -translate-y-1/2 transition-all ${require2FA ? 'right-1 bg-[#00daf6]' : 'left-1 bg-[#bac9cd]'
                        }`}
                    ></div>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#e5e2e1]">Auto-lock inactive (15m)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoLock(!autoLock);
                      showToast(`Auto-lock ${!autoLock ? 'Enabled' : 'Disabled'}`);
                    }}
                    className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer border ${autoLock ? 'bg-[#00daf6]/20 border-[#00daf6]/30' : 'bg-[#2a2a2a] border-[#3b494c]/30'
                      }`}
                  >
                    <div
                      className={`w-3 h-3 rounded-full absolute top-1/2 -translate-y-1/2 transition-all ${autoLock ? 'right-1 bg-[#00daf6]' : 'left-1 bg-[#bac9cd]'
                        }`}
                    ></div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Footer Stats / Status Bar */}
        <footer className="pt-4 border-t border-[#3b494c]/20 flex flex-wrap justify-between items-center gap-4 bg-[#1c1b1b] p-6 rounded-2xl">
          <div className="flex items-center gap-8">
            <div className="flex flex-col font-mono">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Active Alerts</span>
              <span className="text-xl font-bold text-[#FFD700]">0</span>
            </div>
            <div className="flex flex-col border-l border-[#3b494c]/30 pl-8 font-mono">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Encrypted Streams</span>
              <span className="text-xl font-bold text-[#e5e2e1]">1.2M+</span>
            </div>
            <div className="flex flex-col border-l border-[#3b494c]/30 pl-8 font-mono">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">API Health</span>
              <span className="text-xl font-bold text-[#00daf6]">Nominal</span>
            </div>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs">
            <div className="flex items-center gap-2 px-4 py-2 bg-[#353534] rounded-full border border-[#3b494c]/30">
              <span className="material-symbols-outlined text-[#00daf6] text-sm animate-pulse">broadcast_on_home</span>
              <span className="text-[10px] uppercase font-bold">Security Node: ET-ADD-04</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-[#FFD700]/10 text-[#FFD700] rounded-full border border-[#FFD700]/20">
              <span className="material-symbols-outlined text-sm">database</span>
              <span className="text-[10px] uppercase font-bold">Vault Protocol v2.4</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
