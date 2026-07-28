import React, { useState } from 'react';

interface AdminsDashboardViewProps {
  onBack?: () => void;
}

export const AdminsDashboardView: React.FC<AdminsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const adminList = [
    {
      initials: 'AY',
      name: 'Abel Yohannes',
      role: 'Regional Lead',
      email: 'abel.y@zema.et',
      color: 'bg-[#00daf6]/20 text-[#00daf6]',
      scopes: ['CONTENT', 'ARTISTS'],
    },
    {
      initials: 'MT',
      name: 'Makeda Tesfaye',
      role: 'Curator',
      email: 'makeda.t@zema.et',
      color: 'bg-[#FFD700]/20 text-[#FFD700]',
      scopes: ['CONTENT'],
    },
    {
      initials: 'BK',
      name: 'Bereket Kebede',
      role: 'Revenue Op',
      email: 'bereket.k@zema.et',
      color: 'bg-[#353534] text-[#bac9cd]',
      scopes: ['REVENUE', 'REPORTS'],
    },
    {
      initials: 'SA',
      name: 'Sara Ahmed',
      role: 'Editor',
      email: 'sara.a@zema.et',
      color: 'bg-[#00daf6]/20 text-[#00daf6]',
      scopes: ['CONTENT', 'MARKETING'],
    },
  ];

  const filteredAdmins = adminList.filter(
    (a) =>
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.role.toLowerCase().includes(searchQuery.toLowerCase())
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

      {/* Brand / Navigation Replacement */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-[#2a2a2a]">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest hover:-translate-x-1 transition-transform cursor-pointer group font-bold mr-2"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Dashboard</span>
            </button>
          )}
          <h1 className="text-2xl font-bold text-[#00daf6]">Zema Control</h1>
          <div className="h-6 w-px bg-[#3b494c]/30 mx-1"></div>
          <p className="text-[#bac9cd] font-mono text-xs uppercase tracking-widest font-bold">
            Internal Admin Node
          </p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#bac9cd] text-sm">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Quick Search..."
              className="w-full bg-[#1c1b1b] border border-[#3b494c]/40 rounded-full py-1.5 pl-9 pr-4 text-xs font-mono text-[#e5e2e1] focus:outline-none focus:border-[#00daf6]"
            />
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#00daf6]/10 border border-[#00daf6]/20 rounded-full font-mono text-xs text-[#00daf6] font-bold">
            <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
              dns
            </span>
            <span>Online</span>
          </div>
        </div>
      </header>

      {/* Dashboard Header */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-[#e5e2e1]">
            Admin Management
          </h2>
          <p className="text-[#bac9cd] text-sm mt-1">
            Manage internal access and scope permissions for the Zema platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => showToast('Opening Admin Credential Creation Modal...')}
          className="bg-[#00daf6] text-[#00363e] px-6 py-3 rounded-full font-mono text-xs font-bold uppercase flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#00daf6]/20 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Create Admin</span>
        </button>
      </section>

      {/* Stats Grid (Bento Style) */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all">
          <p className="font-mono text-xs text-[#bac9cd] uppercase mb-2 font-bold tracking-widest">
            Total Admins
          </p>
          <div className="flex items-end justify-between">
            <span className="text-4xl font-bold text-[#e5e2e1]">12</span>
            <span className="text-[#00daf6] bg-[#00daf6]/10 border border-[#00daf6]/20 px-2.5 py-1 rounded text-xs font-mono font-bold">
              +2 this month
            </span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all">
          <p className="font-mono text-xs text-[#bac9cd] uppercase mb-2 font-bold tracking-widest">
            Active Sessions
          </p>
          <div className="flex items-end justify-between">
            <span className="text-4xl font-bold text-[#e5e2e1]">04</span>
            <span className="text-[#FFD700] bg-[#FFD700]/10 border border-[#FFD700]/20 px-2.5 py-1 rounded text-xs font-mono font-bold">
              High Load
            </span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 col-span-1 md:col-span-2 relative overflow-hidden hover:-translate-y-1 transition-all">
          <div className="relative z-10">
            <p className="font-mono text-xs text-[#bac9cd] uppercase mb-2 font-bold tracking-widest">
              System Health
            </p>
            <span className="text-2xl font-bold text-[#00daf6]">99.9% Uptime</span>
            <p className="text-[10px] text-[#bac9cd] mt-2 font-mono uppercase tracking-widest">
              LAST INCIDENT: 42 DAYS AGO
            </p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-20 transform translate-y-4 translate-x-4 pointer-events-none">
            <span className="material-symbols-outlined text-[120px] text-[#00daf6]">security</span>
          </div>
        </div>
      </section>

      {/* Main Layout: Table + Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Admin Table */}
        <section className="lg:col-span-2 glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden">
          <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex justify-between items-center">
            <h4 className="text-lg font-bold text-[#e5e2e1]">Platform Administrators</h4>
            <span className="font-mono text-xs bg-[#353534] px-3 py-1 rounded-full text-[#bac9cd] font-bold">
              SECURE VIEW
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-sans">
              <thead>
                <tr className="bg-[#0e0e0e]/50 font-mono text-xs text-[#bac9cd] uppercase border-b border-[#3b494c]/20">
                  <th className="px-6 py-4 font-bold">Admin Name</th>
                  <th className="px-6 py-4 font-bold">Email Address</th>
                  <th className="px-6 py-4 font-bold">Permission Scope</th>
                  <th className="px-6 py-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                {filteredAdmins.map((admin, idx) => (
                  <tr key={idx} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs ${admin.color}`}
                        >
                          {admin.initials}
                        </div>
                        <div>
                          <p className="font-bold text-[#e5e2e1]">{admin.name}</p>
                          <p className="text-xs text-[#bac9cd] font-mono uppercase">{admin.role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#bac9cd]">{admin.email}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {admin.scopes.map((s, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded border border-[#00daf6]/30 text-[#00daf6] font-mono text-[10px] font-bold"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => showToast(`Opening permissions options for ${admin.name}...`)}
                        className="text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer p-1"
                      >
                        <span className="material-symbols-outlined text-[20px]">more_vert</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-[#0e0e0e]/30 text-center border-t border-[#3b494c]/10 font-mono text-xs">
            <button
              type="button"
              onClick={() => showToast('Displaying all 12 platform administrator accounts...')}
              className="text-[#00daf6] font-bold hover:underline uppercase cursor-pointer"
            >
              View All Administrators (12)
            </button>
          </div>
        </section>

        {/* Audit Trail Section */}
        <aside className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-lg font-bold text-[#e5e2e1]">Audit Trail</h4>
              <span className="material-symbols-outlined text-[#00daf6]" style={{ fontVariationSettings: "'FILL' 1" }}>
                history
              </span>
            </div>
            <p className="text-[10px] text-[#bac9cd] font-mono uppercase font-bold tracking-widest">
              REAL-TIME MONITORING
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 max-h-[500px] text-xs">
            {/* Audit Item 1 */}
            <div className="relative pl-6 border-l border-[#3b494c]/30 pb-2">
              <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-[#00daf6] shadow-[0_0_8px_rgba(0,218,246,0.5)]"></div>
              <p className="font-mono text-[10px] text-[#bac9cd] mb-1">02 MIN AGO</p>
              <p className="text-[#e5e2e1]">
                <span className="text-[#00daf6] font-bold">Abel Yohannes</span> updated permission scope for{' '}
                <span className="text-[#a2efff] font-bold">Sara Ahmed</span>.
              </p>
              <div className="mt-2 p-2 bg-[#353534]/40 rounded-lg text-[10px] font-mono border border-[#3b494c]/20 text-[#00daf6] font-bold">
                + ADDED: MARKETING_ACCESS
              </div>
            </div>

            {/* Audit Item 2 */}
            <div className="relative pl-6 border-l border-[#3b494c]/30 pb-2">
              <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-[#3b494c]"></div>
              <p className="font-mono text-[10px] text-[#bac9cd] mb-1">14 MIN AGO</p>
              <p className="text-[#e5e2e1]">
                <span className="text-[#FFD700] font-bold">Makeda Tesfaye</span> uploaded 12 new tracks to{' '}
                <span className="text-[#a2efff] font-bold">Ethiopian Jazz</span> collection.
              </p>
            </div>

            {/* Audit Item 3 */}
            <div className="relative pl-6 border-l border-[#3b494c]/30 pb-2">
              <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-[#ffb4ab] shadow-[0_0_8px_rgba(255,180,171,0.5)]"></div>
              <p className="font-mono text-[10px] text-[#bac9cd] mb-1">1 HOUR AGO</p>
              <p className="text-[#e5e2e1]">
                <span className="text-[#ffb4ab] font-bold">Bereket Kebede</span> attempted unauthorized export of revenue data.
              </p>
              <div className="mt-2 p-2 bg-[#93000a]/20 rounded-lg text-[10px] font-mono border border-[#ffb4ab]/30 text-[#ffb4ab] font-bold">
                FLAGGED: SYSTEM_RESTRICTION
              </div>
            </div>

            {/* Audit Item 4 */}
            <div className="relative pl-6 border-l border-[#3b494c]/30 pb-2">
              <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-[#3b494c]"></div>
              <p className="font-mono text-[10px] text-[#bac9cd] mb-1">2 HOURS AGO</p>
              <p className="text-[#e5e2e1]">
                <span className="text-[#00daf6] font-bold">System</span> automatically cleared cache for Addis Node.
              </p>
            </div>
          </div>

          <div className="p-4 border-t border-[#3b494c]/20 text-center font-mono text-xs">
            <button
              type="button"
              onClick={() => showToast('Downloading complete admin audit logs (CSV)...')}
              className="text-[#bac9cd] hover:text-[#00daf6] transition-colors uppercase font-bold flex items-center justify-center gap-2 w-full cursor-pointer"
            >
              <span>Download Full Logs</span>
              <span className="material-symbols-outlined text-[14px]">download</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
