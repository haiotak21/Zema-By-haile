import React, { useState } from 'react';

interface SystemAlertsViewProps {
  onBack?: () => void;
}

export const SystemAlertsView: React.FC<SystemAlertsViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [alertFilter, setAlertFilter] = useState<'all' | 'critical' | 'warning' | 'resolved'>('all');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#0b0b0b] overflow-y-auto text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6]/30 p-6 md:p-8 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 pb-4 border-b border-[#2a2a2a]">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-2 hover:-translate-x-1 transition-transform cursor-pointer group"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Notifications</span>
            </button>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1] flex items-center gap-3">
              <span className="material-symbols-outlined text-3xl text-[#00daf6]">bolt</span>
              System Alerts <span className="text-[#00daf6]">.</span>
            </h1>
            <p className="text-[#bac9cd] text-sm max-w-xl mt-1">
              Real-time telemetry and infrastructure alert stream. Monitor active node warnings, memory spikes, and authentication security breaches.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-[#1c1b1b] p-3 rounded-xl border border-[#3b494c]/20">
            <div className="flex flex-col items-end">
              <span className="font-mono text-xs text-[#ffb4ab] font-bold">ALERT STATUS</span>
              <span className="text-xl font-bold leading-none text-[#e5e2e1]">3 Active Alerts</span>
            </div>
            <span className="w-3 h-3 rounded-full bg-[#ffb4ab] animate-ping"></span>
          </div>
        </header>

        {/* Stats Summary Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
              Threat Severity
            </p>
            <h3 className="text-2xl font-bold text-[#ffb4ab]">CRITICAL</h3>
            <p className="text-[11px] text-[#ffb4ab] mt-1 font-mono">2 Critical • 1 Warning</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
              Active Nodes
            </p>
            <h3 className="text-2xl font-bold text-emerald-400">124 / 124</h3>
            <p className="text-[11px] text-emerald-400 mt-1 font-mono">Operational Cluster</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
              MTTR (Resolution)
            </p>
            <h3 className="text-2xl font-bold text-[#00daf6]">14 mins</h3>
            <p className="text-[11px] text-[#bac9cd] mt-1 font-mono">Automated Recovery Speed</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
              Quarantined IPs
            </p>
            <h3 className="text-2xl font-bold text-[#FFD700]">8 Blocked</h3>
            <p className="text-[11px] text-[#FFD700] mt-1 font-mono">Firewall Rate Limiter Active</p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setAlertFilter('all')}
            className={`px-4 py-2 rounded-full font-bold transition-all cursor-pointer ${alertFilter === 'all'
                ? 'bg-[#00daf6] text-[#00363e]'
                : 'bg-[#201f1f] text-[#bac9cd] border border-[#3b494c]/30 hover:text-white'
              }`}
          >
            All Alerts (3)
          </button>

          <button
            type="button"
            onClick={() => setAlertFilter('critical')}
            className={`px-4 py-2 rounded-full font-bold transition-all cursor-pointer ${alertFilter === 'critical'
                ? 'bg-[#ffb4ab] text-[#690005]'
                : 'bg-[#201f1f] text-[#bac9cd] border border-[#3b494c]/30 hover:text-white'
              }`}
          >
            Critical (2)
          </button>

          <button
            type="button"
            onClick={() => setAlertFilter('warning')}
            className={`px-4 py-2 rounded-full font-bold transition-all cursor-pointer ${alertFilter === 'warning'
                ? 'bg-[#FFD700] text-[#131313]'
                : 'bg-[#201f1f] text-[#bac9cd] border border-[#3b494c]/30 hover:text-white'
              }`}
          >
            Warnings (1)
          </button>
        </div>

        {/* Alert Cards Stream */}
        <div className="space-y-4">
          {/* Alert 1 */}
          {(alertFilter === 'all' || alertFilter === 'critical') && (
            <div className="glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#ffb4ab] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#93000a]/30 border border-[#ffb4ab]/30 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#ffb4ab] text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                    warning
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#ffb4ab] uppercase">
                      CRITICAL • AUTH-SERVER-04
                    </span>
                    <span className="text-[11px] font-mono text-[#bac9cd]">2 mins ago</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#e5e2e1]">
                    Brute Force Authentication Breach Attempt
                  </h3>
                  <p className="text-xs text-[#bac9cd] max-w-2xl">
                    Multiple failed login attempts detected targeting Super Admin root credentials from IP 185.212.118.42 (Diredawa Node). Automated rate limiter triggered.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => showToast('IP 185.212.118.42 Quarantined permanently')}
                  className="px-5 py-2.5 bg-[#93000a] text-[#ffdad6] rounded-xl font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Quarantine IP
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Fetching auth audit logs...')}
                  className="px-5 py-2.5 bg-[#2a2a2a] text-[#e5e2e1] border border-[#3b494c]/30 rounded-xl font-bold hover:bg-[#353534] transition-all cursor-pointer"
                >
                  Inspect Logs
                </button>
              </div>
            </div>
          )}

          {/* Alert 2 */}
          {(alertFilter === 'all' || alertFilter === 'warning') && (
            <div className="glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#FFD700] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#FFD700] text-2xl">database</span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#FFD700] uppercase">
                      WARNING • STORAGE-NODE-B
                    </span>
                    <span className="text-[11px] font-mono text-[#bac9cd]">15 mins ago</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#e5e2e1]">
                    High Media Storage Utilization (89%)
                  </h3>
                  <p className="text-xs text-[#bac9cd] max-w-2xl">
                    Media storage cluster 'Tizita-Main' is approaching capacity limit. High-bitrate FLAC uploads may experience throttling unless volume is expanded.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => showToast('Storage Volume Expansion initiated')}
                  className="px-5 py-2.5 bg-[#FFD700] text-[#131313] rounded-xl font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Expand Storage
                </button>
              </div>
            </div>
          )}

          {/* Alert 3 */}
          {(alertFilter === 'all' || alertFilter === 'critical') && (
            <div className="glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#ffb4ab] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#93000a]/30 border border-[#ffb4ab]/30 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#ffb4ab] text-2xl">sync_problem</span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#ffb4ab] uppercase">
                      CRITICAL • CDN-EDGE-BAHIR-DAR
                    </span>
                    <span className="text-[11px] font-mono text-[#bac9cd]">42 mins ago</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#e5e2e1]">
                    CDN Edge Propagation Timeout
                  </h3>
                  <p className="text-xs text-[#bac9cd] max-w-2xl">
                    HLS multi-bitrate audio sync timed out on North Edge (Bahir Dar). CRC integrity validation pending.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => showToast('Re-sync signal dispatched to Bahir Dar Node')}
                  className="px-5 py-2.5 bg-[#00daf6] text-[#00363e] rounded-xl font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Trigger Re-sync
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
