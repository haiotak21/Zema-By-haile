import React, { useState } from 'react';

interface ReportsDashboardViewProps {
  onBack?: () => void;
}

export const ReportsDashboardView: React.FC<ReportsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [reportType, setReportType] = useState('User Growth');
  const [startDate, setStartDate] = useState('2023-10-01');
  const [endDate, setEndDate] = useState('2023-10-31');
  const [format, setFormat] = useState('PDF');
  const [auditSearch, setAuditSearch] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const auditLogs = [
    {
      admin: 'Admin Abel',
      time: '2m ago',
      text: "Changed permissions for User X (Moderator) to 'Read Only'.",
      color: 'border-[#00daf6]',
    },
    {
      admin: 'System Core',
      time: '15m ago',
      text: 'Automated backup of Global_Revenue_DB completed successfully.',
      color: 'border-[#3b494c]',
    },
    {
      admin: 'Admin Sara',
      time: '32m ago',
      text: 'Uploaded new content block for Tizita_Essentials_Playlist.',
      color: 'border-[#3b494c]',
    },
    {
      admin: 'Security Watch',
      time: '1h ago',
      text: 'Failed login attempt from IP 192.168.1.104. Blocked for 10 minutes.',
      color: 'border-[#ffb4ab]',
    },
    {
      admin: 'Admin Elias',
      time: '2h ago',
      text: 'Exported CSV report: Weekly_Artist_Payouts.',
      color: 'border-[#3b494c]',
    },
    {
      admin: 'System Core',
      time: '4h ago',
      text: 'Memory cache purged. Server performance optimized.',
      color: 'border-[#3b494c]',
    },
  ];

  const filteredLogs = auditLogs.filter(
    (log) =>
      log.admin.toLowerCase().includes(auditSearch.toLowerCase()) ||
      log.text.toLowerCase().includes(auditSearch.toLowerCase())
  );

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
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#2a2a2a]">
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
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs text-[#00daf6] tracking-widest uppercase font-bold">
              Zema Systems
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-[#00daf6] animate-pulse"></div>
          </div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1]">
            Admin Reports & Audit Log
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[#bac9cd] font-mono text-[10px] uppercase font-bold">SYSTEM STATUS</span>
            <span className="text-[#00daf6] font-bold font-mono">OPERATIONAL</span>
          </div>
          <button
            type="button"
            onClick={() => showToast('Refreshed audit logs and system status.')}
            className="bg-[#2a2a2a] p-3 rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[#e5e2e1]">refresh</span>
          </button>
        </div>
      </header>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Column: Report Controls & List */}
        <div className="md:col-span-8 flex flex-col gap-6">
          {/* Report Generation Section */}
          <section className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <div className="flex items-center gap-3 mb-6">
              <span className="material-symbols-outlined text-[#00daf6] bg-[#00daf6]/10 p-2 rounded-xl text-xl">
                analytics
              </span>
              <h2 className="text-xl font-bold text-[#e5e2e1]">Generate New Report</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold ml-1">
                  Report Type
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="bg-[#1c1b1b] border border-[#3b494c]/40 text-[#e5e2e1] rounded-xl py-3 px-4 text-xs font-mono focus:border-[#00daf6] focus:outline-none"
                >
                  <option>User Growth</option>
                  <option>Revenue</option>
                  <option>Content Performance</option>
                  <option>Security Audit</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold ml-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-[#1c1b1b] border border-[#3b494c]/40 text-[#e5e2e1] rounded-xl py-3 px-4 text-xs font-mono focus:border-[#00daf6] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold ml-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-[#1c1b1b] border border-[#3b494c]/40 text-[#e5e2e1] rounded-xl py-3 px-4 text-xs font-mono focus:border-[#00daf6] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold ml-1">
                  Format
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="flex-1 bg-[#1c1b1b] border border-[#3b494c]/40 text-[#e5e2e1] rounded-xl py-3 px-3 text-xs font-mono focus:border-[#00daf6] focus:outline-none"
                  >
                    <option>PDF</option>
                    <option>CSV</option>
                    <option>JSON</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`Generating ${reportType} report (${format}) for period ${startDate} to ${endDate}...`)
                    }
                    className="bg-[#00daf6] text-[#00363e] font-mono font-bold h-[45px] px-5 rounded-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.3)]"
                  >
                    <span className="material-symbols-outlined text-[18px]">downloading</span>
                    <span>RUN</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Recent Reports Table */}
          <section className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex-1 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#00daf6]">history</span>
                <h2 className="text-lg font-bold text-[#e5e2e1]">Recent Reports</h2>
              </div>
              <button
                type="button"
                onClick={() => showToast('Opening complete reports archive...')}
                className="text-[#00daf6] font-mono text-xs hover:underline uppercase font-bold cursor-pointer"
              >
                View Full Archive
              </button>
            </div>

            <div className="overflow-x-auto flex-1 font-sans">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#1c1b1b]/30 font-mono text-xs text-[#bac9cd] uppercase border-b border-[#3b494c]/20">
                    <th className="px-6 py-4 font-bold">Report Name</th>
                    <th className="px-6 py-4 font-bold">Generated Date</th>
                    <th className="px-6 py-4 font-bold">Type</th>
                    <th className="px-6 py-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-[#e5e2e1] font-bold">Q3_Revenue_Summary_Oct23</td>
                    <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs">Oct 24, 2023 • 14:32</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FFD700]/10 text-[#FFD700] border border-[#FFD700]/20">
                        REVENUE
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => showToast('Downloading Q3_Revenue_Summary_Oct23.pdf...')}
                        className="text-[#00daf6] hover:bg-[#00daf6]/10 p-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">download</span>
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-[#e5e2e1] font-bold">Monthly_Active_Users_Oct23</td>
                    <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs">Oct 23, 2023 • 09:15</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20">
                        USER_GROWTH
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => showToast('Downloading Monthly_Active_Users_Oct23.pdf...')}
                        className="text-[#00daf6] hover:bg-[#00daf6]/10 p-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">download</span>
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-[#e5e2e1] font-bold">Security_Audit_Full_Log_V2</td>
                    <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs">Oct 22, 2023 • 11:45</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#ffb4ab]/10 text-[#ffb4ab] border border-[#ffb4ab]/20">
                        SECURITY
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => showToast('Downloading Security_Audit_Full_Log_V2.pdf...')}
                        className="text-[#00daf6] hover:bg-[#00daf6]/10 p-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">download</span>
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-[#e5e2e1] font-bold">Artist_Top_Performers_Global</td>
                    <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs">Oct 21, 2023 • 16:20</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-400/10 text-purple-400 border border-purple-400/20">
                        CONTENT
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => showToast('Downloading Artist_Top_Performers_Global.pdf...')}
                        className="text-[#00daf6] hover:bg-[#00daf6]/10 p-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">download</span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Column: Audit Log & Performance */}
        <div className="md:col-span-4 flex flex-col gap-6">
          {/* Performance Metrics */}
          <section className="grid grid-cols-2 gap-4">
            <div className="glass-card p-4 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between h-32">
              <span className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">
                Active Admins
              </span>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-[#e5e2e1]">12</span>
                <div className="flex items-end gap-1 h-10 w-16 mb-1">
                  <div className="w-1.5 bg-[#00daf6] rounded-t h-[30%]"></div>
                  <div className="w-1.5 bg-[#00daf6] rounded-t h-[50%]"></div>
                  <div className="w-1.5 bg-[#00daf6] rounded-t h-[80%]"></div>
                  <div className="w-1.5 bg-[#00daf6] rounded-t h-[60%]"></div>
                  <div className="w-1.5 bg-[#00daf6] rounded-t h-[100%]"></div>
                </div>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between h-32">
              <span className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">
                API Latency
              </span>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-[#e5e2e1]">42ms</span>
                <div className="flex items-end gap-1 h-10 w-16 mb-1">
                  <div className="w-1.5 bg-[#FFD700] rounded-t h-[80%]"></div>
                  <div className="w-1.5 bg-[#FFD700] rounded-t h-[70%]"></div>
                  <div className="w-1.5 bg-[#FFD700] rounded-t h-[40%]"></div>
                  <div className="w-1.5 bg-[#FFD700] rounded-t h-[30%]"></div>
                  <div className="w-1.5 bg-[#FFD700] rounded-t h-[20%]"></div>
                </div>
              </div>
            </div>
          </section>

          {/* Audit Trail Log */}
          <section className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex-1 flex flex-col max-h-[520px] overflow-hidden">
            <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#00daf6]">security</span>
                <h2 className="text-lg font-bold text-[#e5e2e1]">Audit Trail</h2>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <div className="w-2 h-2 rounded-full bg-[#ffb4ab] animate-pulse"></div>
                <span className="text-[10px] text-[#bac9cd] font-bold">LIVE</span>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
              {filteredLogs.map((log, idx) => (
                <div key={idx} className={`border-l-2 pl-4 py-1 ${log.color}`}>
                  <div className="flex items-start justify-between mb-1">
                    <span className="font-bold text-[#e5e2e1]">{log.admin}</span>
                    <span className="text-[10px] font-mono text-[#bac9cd]">{log.time}</span>
                  </div>
                  <p className="text-[#bac9cd] leading-tight">{log.text}</p>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-[#3b494c]/20 bg-[#1c1b1b]/50">
              <div className="relative">
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter audit logs..."
                  className="w-full bg-[#1c1b1b] border border-[#3b494c]/30 text-[#e5e2e1] rounded-lg py-2 px-3 pl-3 pr-8 text-xs font-mono focus:border-[#00daf6] focus:outline-none"
                />
                <span className="material-symbols-outlined absolute right-2.5 top-2 text-[#bac9cd] text-sm">
                  search
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* System Footer Stats */}
      <footer className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4">
        <div className="flex items-center gap-4 glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
          <div
            className="w-14 h-14 rounded-xl bg-cover bg-center border border-[#00daf6]/20 shrink-0"
            style={{
              backgroundImage:
                "url('https://lh3.googleusercontent.com/aida-public/AB6AXuB5G9xnOtPVSjH8BOmpkG3g0Y5gf70HHiy7zR7N9fJczrDr7LJIWuScx4Wq0ir7Cru-XpVUgEHVAwT7R-5kbHxfpHP2JiU4EfKFMyO9rzptUUYgRsLyfYA1CfbUm4bvzHzuNS98qyY_HdAi_YeoaJF8Vfaxu7hWb9wNQvQCoTs_Sst8sLOggBcqsKtY1A_6pCiCxAbEFS-9loP2Lnfji74b_NVTdaV-_WjwD4ewSdD97HNUaXf2RZEt8k65FRV0rlppdM8Ou0QcIIA')",
            }}
          ></div>
          <div>
            <h3 className="font-bold text-[#e5e2e1]">Storage Capacity</h3>
            <div className="w-32 h-1.5 bg-[#353534] rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#00daf6] w-[65%]"></div>
            </div>
            <p className="text-[10px] font-mono text-[#bac9cd] mt-1 uppercase font-bold">
              1.2TB / 2.0TB Used
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
          <div
            className="w-14 h-14 rounded-xl bg-cover bg-center border border-[#FFD700]/20 shrink-0"
            style={{
              backgroundImage:
                "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD7ECNDdw2D-QF2Q3IgqkRPnFq5vqTtasJWe5Vf-ou6vvLYLQu5tSkSEqRsLoktwl97APjYg7n6ZfFBou6_dJi1TIN82iqC4ocA19hdswpOLJ_WgeRaZtPohYogKdla4VdgMSCjuNIaDHPvxTWHxqKys5LLK2f7sFLgANvDW6SekNItmv2w69UTSGjgb9dMggdqi4lXL3phmpnI0oo9j50rEDMbCAHY_kL7J0SiaG218hOLrKYc2dI3ZuVgzdJUKcf7BTac8JGypeY')",
            }}
          ></div>
          <div>
            <h3 className="font-bold text-[#e5e2e1]">Concurrent Listeners</h3>
            <p className="text-2xl font-bold text-[#FFD700] tracking-tight">84,102</p>
            <p className="text-[10px] font-mono text-[#bac9cd] uppercase font-bold tracking-wider">
              +12% vs last hour
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 glass-card p-6 rounded-2xl bg-[#00daf6]/5 border border-[#00daf6]/20">
          <div className="flex flex-col">
            <h3 className="font-bold text-[#00daf6]">Next Security Scan</h3>
            <p className="text-[#e5e2e1] text-xs mt-1">Automatic scheduled scan starts in 04:22:15</p>
            <button
              type="button"
              onClick={() => showToast('Bypassing security scan timer for testing...')}
              className="text-[10px] font-mono text-[#00daf6] underline mt-2 text-left uppercase font-bold cursor-pointer"
            >
              Bypass for testing
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
