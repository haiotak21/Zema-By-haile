import React, { useState } from 'react';

interface SecurityFlagsViewProps {
  onBack?: () => void;
}

export const SecurityFlagsView: React.FC<SecurityFlagsViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [blockedIps, setBlockedIps] = useState<string[]>([]);
  const [manualIp, setManualIp] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleBlockIp = (ip: string) => {
    if (!blockedIps.includes(ip)) {
      setBlockedIps((prev) => [...prev, ip]);
      showToast(`IP ${ip} successfully blocked`);
    }
  };

  const handleManualBan = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualIp.trim()) {
      handleBlockIp(manualIp.trim());
      setManualIp('');
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#0b0b0b] overflow-y-auto text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6] selection:text-[#131313] p-6 md:p-8 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Global Background Scanline Shader */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-10 bg-[radial-gradient(#00daf6_1px,transparent_1px)] [background-size:16px_16px]"></div>

      <main className="relative z-10 max-w-[1600px] mx-auto flex flex-col gap-6">
        {/* Header Section */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#2a2a2a]">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[#00daf6]">
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                gpp_maybe
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.2em] font-bold">
                Security Protocol 442
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-[#e5e2e1]">
              Security Flags & Audits
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#201f1f]/80 hover:bg-[#353534] transition-all group border border-[#3b494c]/30 cursor-pointer active:scale-95 text-sm font-medium"
            >
              <span className="material-symbols-outlined text-[20px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Notifications</span>
            </button>

            <div className="hidden md:flex flex-col items-end">
              <span className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold">SYSTEM STATUS</span>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#00daf6] animate-pulse"></div>
                <span className="font-mono text-xs text-[#00daf6] font-bold">THREAT MONITOR ACTIVE</span>
              </div>
            </div>
          </div>
        </header>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Live Security Audit Log */}
          <section className="lg:col-span-8 glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col overflow-hidden relative">
            <div className="p-4 border-b border-[#3b494c]/20 flex justify-between items-center bg-[#1c1b1b]/50">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#00daf6]">list_alt</span>
                <h2 className="text-lg font-bold text-[#e5e2e1]">Audit Log</h2>
              </div>
              <div className="flex gap-2">
                <span className="px-3 py-1 rounded-full bg-[#93000a]/20 border border-[#ffb4ab]/30 text-[#ffb4ab] text-[10px] font-mono font-bold uppercase">
                  4 Critical
                </span>
                <span className="px-3 py-1 rounded-full bg-[#00daf6]/10 border border-[#00daf6]/30 text-[#00daf6] text-[10px] font-mono font-bold uppercase">
                  Real-time
                </span>
              </div>
            </div>

            <div className="overflow-y-auto max-h-[600px] flex-grow font-sans">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#0e0e0e]/90 backdrop-blur-md z-20">
                  <tr className="font-mono text-xs text-[#bac9cd] border-b border-[#3b494c]/20">
                    <th className="p-4 font-bold uppercase tracking-widest">Timestamp</th>
                    <th className="p-4 font-bold uppercase tracking-widest">Event</th>
                    <th className="p-4 font-bold uppercase tracking-widest">Source IP</th>
                    <th className="p-4 font-bold uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                  {/* Entry 1 */}
                  <tr className="group hover:bg-white/5 transition-colors">
                    <td className="p-4 font-mono text-xs text-[#bac9cd]">14:22:09 UTC</td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-[#ffb4ab] flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">warning</span> 2FA Failure
                        </span>
                        <span className="text-xs text-[#bac9cd]">User: admin_abebe_88</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-xs">
                      197.156.102.45 <span className="text-[10px] text-[#bac9cd] ml-1">(Addis Ababa, ET)</span>
                    </td>
                    <td className="p-4 text-right">
                      {blockedIps.includes('197.156.102.45') ? (
                        <span className="font-mono text-[10px] uppercase text-[#bac9cd] bg-[#2a2a2a] px-3 py-1 rounded-full font-bold">
                          BLOCKED
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBlockIp('197.156.102.45')}
                          className="px-4 py-1.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold font-mono text-xs uppercase tracking-tighter hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          Block IP
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* Entry 2 */}
                  <tr className="group hover:bg-white/5 transition-colors">
                    <td className="p-4 font-mono text-xs text-[#bac9cd]">14:18:44 UTC</td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-[#FFD700] flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">security</span> Unusual Login Attempt
                        </span>
                        <span className="text-xs text-[#bac9cd]">Multiple devices detected</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-xs">
                      45.22.11.201 <span className="text-[10px] text-[#bac9cd] ml-1">(Frankfurt, DE)</span>
                    </td>
                    <td className="p-4 text-right">
                      {blockedIps.includes('45.22.11.201') ? (
                        <span className="font-mono text-[10px] uppercase text-[#bac9cd] bg-[#2a2a2a] px-3 py-1 rounded-full font-bold">
                          BLOCKED
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBlockIp('45.22.11.201')}
                          className="px-4 py-1.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold font-mono text-xs uppercase tracking-tighter hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          Block IP
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* Entry 3 */}
                  <tr className="group hover:bg-white/5 transition-colors">
                    <td className="p-4 font-mono text-xs text-[#bac9cd]">13:55:12 UTC</td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-[#bac9cd] flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">vpn_key</span> Password Reset Request
                        </span>
                        <span className="text-xs text-[#bac9cd]">Unauthenticated Session</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-xs">
                      102.67.12.9 <span className="text-[10px] text-[#bac9cd] ml-1">(Lagos, NG)</span>
                    </td>
                    <td className="p-4 text-right">
                      {blockedIps.includes('102.67.12.9') ? (
                        <span className="font-mono text-[10px] uppercase text-[#bac9cd] bg-[#2a2a2a] px-3 py-1 rounded-full font-bold">
                          BLOCKED
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBlockIp('102.67.12.9')}
                          className="px-4 py-1.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold font-mono text-xs uppercase tracking-tighter hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          Block IP
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* Entry 4 */}
                  <tr className="group hover:bg-white/5 transition-colors">
                    <td className="p-4 font-mono text-xs text-[#bac9cd]">13:40:01 UTC</td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-[#ffb4ab] flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">dangerous</span> Brute Force Detect
                        </span>
                        <span className="text-xs text-[#bac9cd]">Target: API Endpoint /v1/auth</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-xs">
                      203.0.113.42 <span className="text-[10px] text-[#bac9cd] ml-1">(Mumbai, IN)</span>
                    </td>
                    <td className="p-4 text-right">
                      {blockedIps.includes('203.0.113.42') ? (
                        <span className="font-mono text-[10px] uppercase text-[#bac9cd] bg-[#2a2a2a] px-3 py-1 rounded-full font-bold">
                          BLOCKED
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBlockIp('203.0.113.42')}
                          className="px-4 py-1.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold font-mono text-xs uppercase tracking-tighter hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          Block IP
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* Entry 5 */}
                  <tr className="group hover:bg-white/5 transition-colors opacity-50">
                    <td className="p-4 font-mono text-xs text-[#bac9cd]">13:32:15 UTC</td>
                    <td className="p-4">
                      <div className="flex flex-col text-[#bac9cd]">
                        <span className="font-bold flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">info</span> Blocked IP Access Attempt
                        </span>
                        <span className="text-xs">Firewall match: R-402</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-xs text-[#ffb4ab]">
                      91.241.19.12 <span className="text-[10px] text-[#bac9cd] ml-1">(St. Petersburg, RU)</span>
                    </td>
                    <td className="p-4 text-right">
                      <span className="font-mono text-[10px] uppercase text-[#bac9cd] font-bold">
                        ALREADY BLOCKED
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Right Column: Geolocation & Stats */}
          <section className="lg:col-span-4 flex flex-col gap-6">
            {/* Map Widget */}
            <div className="glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col h-[340px] shadow-[0_0_20px_rgba(0,218,246,0.1)]">
              <div className="p-4 border-b border-[#3b494c]/20 flex justify-between items-center bg-[#1c1b1b]/50">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00daf6]">public</span>
                  <span className="font-bold text-sm text-[#e5e2e1]">Threat Origin Map</span>
                </div>
                <span className="animate-pulse flex items-center gap-1 text-[10px] font-mono text-[#00daf6] font-bold">
                  <span className="w-1.5 h-1.5 bg-[#00daf6] rounded-full"></span> LIVE
                </span>
              </div>

              <div className="relative flex-grow bg-[#1c1b1b] overflow-hidden">
                <img
                  className="w-full h-full object-cover grayscale contrast-125 brightness-75 opacity-60"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgB3-tZFfChTz-KPrWhDBeF_peeSqPErVsfq8a594Kp7GxdKMF0v2MrQJmRTy69aU-cMP0iZgdQJTj-xqhwcjZvxY_nPsJk6pWc54vlsOhXfco5d8wWY0kRfCNaRLmdTWzgZ24Px1utgNuWwbAv7ako6n9tLue0bUaQso49PkfIqa6KYTFrPNoD2oy65TRwjh6JNIa7eUavS2YNZyfbjYOoAFQwKKGA8P9ERLn1WtTDIVXKsWG3SZzHY8rZ3Ro5esJzyvWcDe8EEc"
                  alt="Threat World Map"
                />

                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <div className="p-2 bg-[#201f1f]/80 backdrop-blur-md rounded-lg text-[10px] font-mono border border-[#3b494c]/30">
                    <p className="text-[#bac9cd]">HIGHEST ACTIVITY</p>
                    <p className="text-[#00daf6] font-bold">ADDIS ABABA (82%)</p>
                  </div>
                </div>

                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-[200px] h-[200px] border border-[#00daf6]/20 rounded-full animate-ping opacity-30"></div>
                </div>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-panel p-4 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                <p className="font-mono text-xs text-[#bac9cd] mb-1 uppercase tracking-widest font-bold">Active Blocks</p>
                <h3 className="text-2xl font-bold text-[#00daf6]">1,242</h3>
                <div className="mt-2 flex items-center gap-1 text-[#FFD700] text-[10px] font-mono">
                  <span className="material-symbols-outlined text-[12px]">trending_up</span> +14% this week
                </div>
              </div>

              <div className="glass-panel p-4 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                <p className="font-mono text-xs text-[#bac9cd] mb-1 uppercase tracking-widest font-bold">Fail Rate</p>
                <h3 className="text-2xl font-bold text-[#e5e2e1]">2.4%</h3>
                <div className="mt-2 flex items-center gap-1 text-[#ffb4ab] text-[10px] font-mono">
                  <span className="material-symbols-outlined text-[12px]">shield_with_heart</span> Critical threshold
                </div>
              </div>
            </div>

            {/* Quick Actions / Manual Ban */}
            <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2 text-[#e5e2e1]">
                <span className="material-symbols-outlined text-[#00daf6]">security_update_warning</span>
                Manual Intervention
              </h3>

              <form onSubmit={handleManualBan} className="flex flex-col gap-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase font-bold">Target IP Address</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualIp}
                    onChange={(e) => setManualIp(e.target.value)}
                    placeholder="e.g. 192.168.1.1"
                    className="flex-grow bg-[#2a2a2a] border border-[#3b494c]/30 rounded-lg px-4 py-2 font-mono text-xs text-[#e5e2e1] focus:outline-none focus:border-[#00daf6]"
                  />
                  <button
                    type="submit"
                    className="bg-[#FFD700] text-[#131313] font-bold px-4 py-2 rounded-lg font-mono text-xs uppercase hover:scale-105 active:scale-95 transition-all cursor-pointer"
                  >
                    Ban
                  </button>
                </div>
              </form>

              <div className="mt-6 pt-4 border-t border-[#3b494c]/20">
                <button
                  type="button"
                  onClick={() => showToast('Emergency System Lock triggered - Requires Tier-1 Auth')}
                  className="w-full py-3 bg-[#93000a]/20 border border-[#ffb4ab]/30 text-[#ffb4ab] font-mono font-bold uppercase text-xs tracking-widest hover:bg-[#93000a]/40 transition-all rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">lock_reset</span>
                  Emergency System Lock
                </button>
                <p className="text-[10px] text-[#bac9cd] text-center mt-2 font-mono italic">
                  Require Tier-1 Admin Authorization
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Footer Ticker */}
        <footer className="pt-4 border-t border-[#3b494c]/20 flex items-center justify-between font-mono text-xs text-[#bac9cd]">
          <div className="flex items-center gap-4">
            <span className="uppercase opacity-50 text-[10px]">Log Stream:</span>
            <span className="text-[#00daf6] text-[11px]">#7718 Connection established ...</span>
            <span className="text-[#e5e2e1] text-[11px]">#7719 Auth handshake success ...</span>
            <span className="text-[#ffb4ab] text-[11px]">#7720 Malformed header from 103.22.x.x ...</span>
          </div>

          <div className="flex items-center gap-4 text-[10px]">
            <span>ENC: AES-256-GCM</span>
            <span>LOC: ADDIS_CENTER_01</span>
          </div>
        </footer>
      </main>
    </div>
  );
};
