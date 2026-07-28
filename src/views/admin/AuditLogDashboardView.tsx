import React, { useState } from 'react';

interface AuditLogDashboardViewProps {
  onBack?: () => void;
}

export const AuditLogDashboardView: React.FC<AuditLogDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [actionCategory, setActionCategory] = useState('All Actions');
  const [otherSessionsRevoked, setOtherSessionsRevoked] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const auditEvents = [
    {
      id: 'ev-1',
      initials: 'MA',
      initialsBg: 'bg-[#00daf6]/20 text-[#00daf6]',
      name: 'Meti Alemu',
      role: 'Content Lead',
      action: 'Updated Artist Payouts',
      actionColor: 'bg-[#353534] border-[#3b494c]/20 text-[#e5e2e1]',
      ip: '196.188.24.112',
      time: '2 mins ago',
      timestamp: 'Oct 24, 14:22:11',
      statusIcon: 'verified_user',
      statusColor: 'text-[#00daf6]',
      category: 'User Management',
    },
    {
      id: 'ev-2',
      initials: 'DT',
      initialsBg: 'bg-[#FFD700]/20 text-[#FFD700]',
      name: 'Dawit Tadesse',
      role: 'Super User',
      action: 'Revoked API Token #204',
      actionColor: 'bg-[#353534] border-[#3b494c]/20 text-[#e5e2e1]',
      ip: '197.156.91.44',
      time: '15 mins ago',
      timestamp: 'Oct 24, 14:09:45',
      statusIcon: 'verified_user',
      statusColor: 'text-[#00daf6]',
      category: 'Security Settings',
    },
    {
      id: 'ev-3',
      initials: '??',
      initialsBg: 'bg-[#93000a]/20 text-[#ffb4ab]',
      name: 'Unknown Admin',
      role: 'External Attempt',
      action: 'Failed Login Attempt (Pass)',
      actionColor: 'bg-[#93000a]/10 border-[#ffb4ab]/20 text-[#ffb4ab]',
      ip: '45.22.112.8',
      time: '42 mins ago',
      timestamp: 'Oct 24, 13:42:01',
      statusIcon: 'block',
      statusColor: 'text-[#ffb4ab]',
      category: 'Security Settings',
    },
    {
      id: 'ev-4',
      initials: 'MA',
      initialsBg: 'bg-[#00daf6]/20 text-[#00daf6]',
      name: 'Meti Alemu',
      role: 'Content Lead',
      action: 'Uploaded "Netsanet" Album Art',
      actionColor: 'bg-[#353534] border-[#3b494c]/20 text-[#e5e2e1]',
      ip: '196.188.24.112',
      time: '1h 12m ago',
      timestamp: 'Oct 24, 13:12:30',
      statusIcon: 'verified_user',
      statusColor: 'text-[#00daf6]',
      category: 'User Management',
    },
    {
      id: 'ev-5',
      initials: 'SK',
      initialsBg: 'bg-[#a2efff]/20 text-[#a2efff]',
      name: 'Sintayehu K.',
      role: 'DevOps Engineer',
      action: 'Flush Edge Cache (ET-1)',
      actionColor: 'bg-[#353534] border-[#3b494c]/20 text-[#e5e2e1]',
      ip: '172.16.0.4',
      time: '2h 5m ago',
      timestamp: 'Oct 24, 12:19:55',
      statusIcon: 'verified_user',
      statusColor: 'text-[#00daf6]',
      category: 'Database Ops',
    },
  ];

  const filteredEvents = auditEvents.filter((ev) => {
    if (actionCategory === 'User Management') return ev.category === 'User Management';
    if (actionCategory === 'Security Settings') return ev.category === 'Security Settings';
    if (actionCategory === 'Database Ops') return ev.category === 'Database Ops';
    return true;
  });

  return (
    <div className="space-y-8 animate-fadeIn text-[#e5e2e1] font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Hero Header Section */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-4 border-b border-[#2a2a2a]">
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
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1]">
            Security & Audit Log
          </h1>
          <p className="text-[#bac9cd] text-sm max-w-xl mt-1">
            Monitor administrative actions, track authentication attempts, and manage active sessions across the Zema ecosystem.
          </p>
        </div>

        <div className="flex gap-4 font-mono text-xs uppercase font-bold">
          <button
            type="button"
            onClick={() => showToast('Exporting security audit log to CSV...')}
            className="px-6 py-2.5 bg-[#2a2a2a] border border-[#3b494c]/30 rounded-full text-[#e5e2e1] hover:bg-[#353534] transition-all flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            <span>EXPORT CSV</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('Refreshed security audit logs stream.')}
            className="px-6 py-2.5 bg-[#00daf6] text-[#00363e] rounded-full hover:scale-105 transition-all flex items-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.3)] active:scale-95"
          >
            <span className="material-symbols-outlined text-sm">refresh</span>
            <span>REFRESH LOGS</span>
          </button>
        </div>
      </section>

      {/* Status Overview Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Failed Logins Card */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="p-2 bg-[#93000a]/20 text-[#ffb4ab] rounded-xl">
              <span className="material-symbols-outlined text-2xl">gpp_maybe</span>
            </span>
            <span className="text-[#ffb4ab] font-mono text-xs font-bold">+12% vs last 24h</span>
          </div>
          <div className="mt-4">
            <p className="text-[#bac9cd] font-mono text-[10px] uppercase font-bold tracking-widest">
              Failed Logins (24h)
            </p>
            <h3 className="text-3xl font-bold text-[#e5e2e1] mt-1">142</h3>
          </div>
        </div>

        {/* Active Sessions Card */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#00daf6] flex flex-col justify-between hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start">
            <span className="p-2 bg-[#00daf6]/10 text-[#00daf6] rounded-xl">
              <span className="material-symbols-outlined text-2xl">sensors</span>
            </span>
            <span className="text-[#00daf6] font-mono text-xs font-bold">System Healthy</span>
          </div>
          <div className="mt-4">
            <p className="text-[#bac9cd] font-mono text-[10px] uppercase font-bold tracking-widest">
              Active Admin Sessions
            </p>
            <h3 className="text-3xl font-bold text-[#e5e2e1] mt-1">
              {otherSessionsRevoked ? '1' : '18'}
            </h3>
          </div>
        </div>

        {/* Geo-Threat Card */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 md:col-span-2 relative overflow-hidden flex flex-col justify-between hover:-translate-y-1 transition-all min-h-[140px]">
          <div className="z-10 relative">
            <p className="text-[#bac9cd] font-mono text-[10px] uppercase font-bold tracking-widest mb-3">
              Live Traffic Map
            </p>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xl font-bold text-[#e5e2e1]">Addis Ababa, ET</h4>
                <p className="text-xs text-[#859397]">Primary Source Cluster</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-[#00daf6]">84%</p>
                <p className="text-[10px] font-mono text-[#859397] uppercase font-bold">Traffic share</p>
              </div>
            </div>
          </div>
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <img
              className="w-full h-full object-cover grayscale contrast-125"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDrfFif5Ako_NiG4tB73O4NNo_ejHWMuyT1lkRxwC6oywEL_Tb_oT1Dq8GE_XSOMGKNUAmhccVX5m7d4yKVcMXO0LgDnKHX89Zc8gYeu_JLJGvDpKcbST49WTskyretGc3iWM3M2Kp62YAO_eOQkmb8vtJyWjQyOEQSHuRcTAm7QIsyWC7SlY1WhMCtM63t-tVXSCIYauaNCZJUIZXs5QzUmVthhVC3t6ponxJeRBs9hSEH77Z1iw5YtbRjgnGsUen1puKSn0G6OWw"
              alt="Live Traffic Map"
            />
          </div>
        </div>
      </section>

      {/* Table & Feed Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Comprehensive Audit Log Table */}
        <div className="lg:col-span-2 glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex justify-between items-center">
            <h3 className="text-lg font-bold text-[#e5e2e1]">Audit Log Activity</h3>
            <div className="flex gap-2">
              <select
                value={actionCategory}
                onChange={(e) => setActionCategory(e.target.value)}
                className="bg-[#353534] border border-[#3b494c]/30 rounded-lg text-xs font-mono font-bold py-1.5 px-3 focus:outline-none focus:border-[#00daf6] text-[#e5e2e1]"
              >
                <option>All Actions</option>
                <option>User Management</option>
                <option>Security Settings</option>
                <option>Database Ops</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans">
              <thead>
                <tr className="bg-[#1c1b1b]/30 font-mono text-xs text-[#bac9cd] uppercase border-b border-[#3b494c]/20">
                  <th className="px-6 py-4 font-bold">Admin</th>
                  <th className="px-6 py-4 font-bold">Action</th>
                  <th className="px-6 py-4 font-bold">IP Address</th>
                  <th className="px-6 py-4 font-bold">Timestamp</th>
                  <th className="px-6 py-4 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs ${ev.initialsBg}`}>
                          {ev.initials}
                        </div>
                        <div>
                          <p className="font-bold text-[#e5e2e1]">{ev.name}</p>
                          <p className="text-[10px] font-mono text-[#859397] uppercase">{ev.role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-mono font-bold py-1 px-2.5 rounded border ${ev.actionColor}`}>
                        {ev.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#859397]">{ev.ip}</td>
                    <td className="px-6 py-4">
                      <p className="text-xs font-medium text-[#e5e2e1]">{ev.time}</p>
                      <p className="text-[10px] font-mono text-[#859397] italic">{ev.timestamp}</p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className={`material-symbols-outlined text-base ${ev.statusColor}`}>
                        {ev.statusIcon}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-[#3b494c]/20 flex justify-between items-center font-mono text-xs text-[#bac9cd] bg-[#1c1b1b]/30">
            <p>Showing 1-{filteredEvents.length} of 4,208 total audit events</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => showToast('Previous page')}
                className="p-1.5 border border-[#3b494c]/30 rounded-lg hover:bg-[#2a2a2a] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={() => showToast('Next page')}
                className="p-1.5 border border-[#3b494c]/30 rounded-lg hover:bg-[#2a2a2a] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* Session Management Sidebar */}
        <div className="space-y-6">
          {/* Session Monitor */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-6">
            <h4 className="text-lg font-bold text-[#e5e2e1] mb-6 flex items-center justify-between">
              <span>Active Sessions</span>
              <span className="px-2.5 py-0.5 bg-[#00daf6]/10 text-[#00daf6] text-[10px] font-mono font-bold rounded-full border border-[#00daf6]/20">
                {otherSessionsRevoked ? '1 ONLINE' : '18 ONLINE'}
              </span>
            </h4>

            <div className="space-y-4">
              {/* Active Session Item 1 */}
              <div className="flex items-start gap-4 p-3 rounded-xl bg-[#0e0e0e] border border-[#00daf6]/20">
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-full bg-[#2a2a2a] overflow-hidden border border-[#00daf6]/30">
                    <img
                      className="w-full h-full object-cover"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuDWySd5tGCcW0242RsK4TPtGt0kSr7mLzNLPSheW2Kcv7Sf2SlL7g2OT6bv6Rnudq5E5IVmcUTJ9ANr4veWzxhE9lBt79-ywq0f8Y2pfA4BQHIRcfXx9a2o-OVndDqscJCeuOcnZL4YCAc2KtoVstwA8MQYiC-Cg9lgx_mn3JeZgCvqIoqN6OqNk5fCmfRlIZ7y2ULfSNST716W9Ozx7h7MoMKM6TunSvbE4vapyoMDEk6_-aHmPxURRyjT671Oi0yLBf15iCVIOyI"
                      alt="Dawit Tadesse"
                    />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#00daf6] rounded-full border-2 border-[#0e0e0e]"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#e5e2e1] truncate">Dawit Tadesse (You)</p>
                  <p className="text-[10px] font-mono text-[#859397] uppercase truncate">
                    Chrome • MacOS • Addis Ababa
                  </p>
                  <p className="text-[10px] font-mono text-[#00daf6] mt-1 font-bold">Current Session</p>
                </div>
              </div>

              {!otherSessionsRevoked && (
                <>
                  {/* Other Session Item 2 */}
                  <div className="flex items-start gap-4 p-3 rounded-xl hover:bg-white/5 transition-all">
                    <div className="w-10 h-10 rounded-full bg-[#2a2a2a] shrink-0 flex items-center justify-center text-[#bac9cd]">
                      <span className="material-symbols-outlined text-lg">devices</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#e5e2e1] truncate">Meti Alemu</p>
                      <p className="text-[10px] font-mono text-[#859397] uppercase truncate">
                        Safari • iPhone 15 • Bahir Dar
                      </p>
                      <p className="text-[10px] font-mono text-[#bac9cd] mt-1">Started 4h ago</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast('Revoked active session for Meti Alemu')}
                      className="p-1 text-[#bac9cd] hover:text-[#ffb4ab] transition-colors cursor-pointer"
                      title="Revoke session"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>

                  {/* Other Session Item 3 */}
                  <div className="flex items-start gap-4 p-3 rounded-xl hover:bg-white/5 transition-all">
                    <div className="w-10 h-10 rounded-full bg-[#2a2a2a] shrink-0 flex items-center justify-center text-[#bac9cd]">
                      <span className="material-symbols-outlined text-lg">terminal</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#e5e2e1] truncate">Sintayehu K.</p>
                      <p className="text-[10px] font-mono text-[#859397] uppercase truncate">
                        Terminal • Linux • CLI Agent
                      </p>
                      <p className="text-[10px] font-mono text-[#bac9cd] mt-1">Started 12h ago</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast('Revoked active session for Sintayehu K.')}
                      className="p-1 text-[#bac9cd] hover:text-[#ffb4ab] transition-colors cursor-pointer"
                      title="Revoke session"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setOtherSessionsRevoked(true);
                showToast('Action Confirmed: All other 17 active admin sessions successfully revoked!');
              }}
              className="w-full mt-6 py-2.5 border border-[#ffb4ab]/40 text-[#ffb4ab] rounded-xl font-mono text-xs font-bold hover:bg-[#93000a]/20 transition-all uppercase tracking-widest cursor-pointer"
            >
              Revoke All Other Sessions
            </button>
          </div>

          {/* Security Insights */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-6 border-t-4 border-t-[#FFD700]">
            <h4 className="text-base font-bold text-[#e5e2e1] mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#FFD700]">lightbulb</span>
              <span>Security Insights</span>
            </h4>

            <div className="space-y-4">
              <div className="p-3 bg-[#FFD700]/5 rounded-xl border border-[#FFD700]/20">
                <p className="text-xs font-mono font-bold text-[#FFD700] uppercase mb-1">
                  Warning: IP Reuse
                </p>
                <p className="text-xs text-[#bac9cd] leading-relaxed">
                  Admin 'Meti A.' logged in from an IP address previously associated with a failed attempt (45.22.x.x).
                </p>
              </div>

              <div className="p-3 bg-[#00daf6]/5 rounded-xl border border-[#00daf6]/20">
                <p className="text-xs font-mono font-bold text-[#00daf6] uppercase mb-1">
                  Policy Update
                </p>
                <p className="text-xs text-[#bac9cd] leading-relaxed">
                  Global session timeout reduced to 30 minutes for non-privileged administrators.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
