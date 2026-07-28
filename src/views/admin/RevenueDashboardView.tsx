import React, { useState } from 'react';

interface RevenueDashboardViewProps {
  onBack?: () => void;
}

export const RevenueDashboardView: React.FC<RevenueDashboardViewProps> = ({ onBack }) => {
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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-4 border-b border-[#2a2a2a]">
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
            Revenue & Payouts
          </h1>
          <p className="text-[#bac9cd] text-sm max-w-xl mt-1">
            Financial orchestration and artist settlements.
          </p>
        </div>

        <div className="flex gap-4 font-mono text-xs font-bold uppercase">
          <button
            type="button"
            onClick={() => showToast('Exporting Revenue & Payouts Financial Report (PDF)...')}
            className="bg-[#2a2a2a] border border-[#3b494c]/30 px-6 py-2.5 rounded-full text-[#e5e2e1] hover:bg-[#353534] transition-colors flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]">download</span>
            <span>Export Report</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('Processing batch payouts for 42 pending artists...')}
            className="bg-[#00daf6] text-[#00363e] px-6 py-2.5 rounded-full hover:scale-105 transition-transform flex items-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.3)] active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]">send</span>
            <span>Process All Payouts</span>
          </button>
        </div>
      </div>

      {/* Bento Grid: Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Total Revenue */}
        <div className="md:col-span-2 glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden group">
          <div className="absolute -right-8 -top-8 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
            <span className="material-symbols-outlined text-[120px] text-[#00daf6]">payments</span>
          </div>
          <p className="font-mono text-xs text-[#bac9cd] mb-4 uppercase font-bold tracking-widest">
            Total Subscription Revenue (MTD)
          </p>
          <div className="flex items-baseline gap-3 flex-wrap">
            <h3 className="text-3xl lg:text-4xl font-bold text-[#00daf6] tracking-tight">
              ETB 1,240,500.00
            </h3>
            <span className="text-[#FFD700] font-mono text-xs font-bold">+12.5%</span>
          </div>
          <div className="mt-6 w-full h-1.5 bg-[#353534] rounded-full overflow-hidden">
            <div className="h-full bg-[#00daf6] w-3/4 shadow-[0_0_10px_rgba(0,218,246,0.5)]"></div>
          </div>
        </div>

        {/* Integration Health: Chapa */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
          <div>
            <p className="font-mono text-xs text-[#bac9cd] mb-4 uppercase font-bold tracking-widest">
              Chapa Integration
            </p>
            <div className="flex items-center justify-between mb-2">
              <span className="text-lg font-bold text-[#e5e2e1]">HEALTHY</span>
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-[#00daf6] animate-pulse"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-[#00daf6]"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-[#00daf6]"></div>
              </div>
            </div>
            <p className="text-xs text-[#bac9cd]">Last successful ping: 2m ago</p>
          </div>
          <div className="mt-4 inline-flex items-center px-3 py-1 bg-[#00daf6]/10 border border-[#00daf6]/20 rounded-lg text-[10px] font-mono font-bold text-[#00daf6] w-fit">
            LATENCY: 45ms
          </div>
        </div>

        {/* Integration Health: Telebirr */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
          <div>
            <p className="font-mono text-xs text-[#bac9cd] mb-4 uppercase font-bold tracking-widest">
              Telebirr Integration
            </p>
            <div className="flex items-center justify-between mb-2">
              <span className="text-lg font-bold text-[#e5e2e1]">STABLE</span>
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-[#00daf6]"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-[#00daf6]"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-[#00daf6] opacity-20"></div>
              </div>
            </div>
            <p className="text-xs text-[#bac9cd]">Active sessions: 1.4k</p>
          </div>
          <div className="mt-4 inline-flex items-center px-3 py-1 bg-[#FFD700]/10 border border-[#FFD700]/20 rounded-lg text-[10px] font-mono font-bold text-[#FFD700] uppercase w-fit">
            Heavy Load
          </div>
        </div>
      </div>

      {/* Payout Queue and Recent Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Artist Payout Queue */}
        <div className="lg:col-span-1 glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex justify-between items-center">
            <h4 className="text-lg font-bold text-[#e5e2e1]">Payout Queue</h4>
            <span className="font-mono text-xs font-bold text-[#FFD700]">42 PENDING</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[460px]">
            {/* Artist Item 1 */}
            <div className="p-3.5 bg-[#201f1f] rounded-xl border border-[#3b494c]/20 hover:border-[#00daf6]/40 transition-colors cursor-pointer group">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#00daf6]/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#00daf6] text-sm">person</span>
                  </div>
                  <p className="font-bold text-[#e5e2e1] text-sm">Rophnan</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#00daf6]">ETB 14,200</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-[#bac9cd] uppercase">3,240 Streams</span>
                <button
                  type="button"
                  onClick={() => showToast('Approved payout ETB 14,200 for Rophnan')}
                  className="text-xs font-mono font-bold text-[#00daf6] hover:underline cursor-pointer"
                >
                  APPROVE
                </button>
              </div>
            </div>

            {/* Artist Item 2 */}
            <div className="p-3.5 bg-[#201f1f] rounded-xl border border-[#3b494c]/20 hover:border-[#00daf6]/40 transition-colors cursor-pointer group">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#00daf6]/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#00daf6] text-sm">person</span>
                  </div>
                  <p className="font-bold text-[#e5e2e1] text-sm">Aster Aweke</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#00daf6]">ETB 28,900</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-[#bac9cd] uppercase">8,100 Streams</span>
                <button
                  type="button"
                  onClick={() => showToast('Approved payout ETB 28,900 for Aster Aweke')}
                  className="text-xs font-mono font-bold text-[#00daf6] hover:underline cursor-pointer"
                >
                  APPROVE
                </button>
              </div>
            </div>

            {/* Artist Item 3 */}
            <div className="p-3.5 bg-[#201f1f] rounded-xl border border-[#3b494c]/20 hover:border-[#00daf6]/40 transition-colors cursor-pointer group">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#00daf6]/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#00daf6] text-sm">person</span>
                  </div>
                  <p className="font-bold text-[#e5e2e1] text-sm">Teddy Afro</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#00daf6]">ETB 12,050</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-[#bac9cd] uppercase">2,800 Streams</span>
                <button
                  type="button"
                  onClick={() => showToast('Approved payout ETB 12,050 for Teddy Afro')}
                  className="text-xs font-mono font-bold text-[#00daf6] hover:underline cursor-pointer"
                >
                  APPROVE
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => showToast('Opening full payout queue list...')}
              className="w-full py-3 text-xs font-mono font-bold text-[#bac9cd] hover:text-[#00daf6] transition-colors uppercase tracking-widest cursor-pointer"
            >
              View Full Queue
            </button>
          </div>
        </div>

        {/* Recent Payout Log Table */}
        <div className="lg:col-span-2 glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex justify-between items-center">
            <h4 className="text-lg font-bold text-[#e5e2e1]">Recent Payout Log</h4>
            <span className="px-3 py-1 bg-[#353534] rounded-full text-xs font-mono text-[#bac9cd]">
              Last 24 Hours
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans">
              <thead>
                <tr className="border-b border-[#3b494c]/20 font-mono text-xs text-[#bac9cd] uppercase">
                  <th className="p-4 font-bold">Transaction ID</th>
                  <th className="p-4 font-bold">Artist</th>
                  <th className="p-4 font-bold">Amount</th>
                  <th className="p-4 font-bold">Gateway</th>
                  <th className="p-4 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                <tr className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono text-xs text-[#859397]">TXN-882104</td>
                  <td className="p-4 font-bold text-[#e5e2e1]">Gigi Shibabaw</td>
                  <td className="p-4 font-mono text-[#00daf6] font-bold">ETB 8,400.00</td>
                  <td className="p-4">
                    <span className="text-[10px] font-mono font-bold border border-[#3b494c]/30 px-2 py-0.5 rounded text-[#e5e2e1]">
                      CHAPA
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-[#00daf6] rounded-full"></div>
                      <span className="text-[10px] font-mono font-bold text-[#00daf6]">PROCESSED</span>
                    </div>
                  </td>
                </tr>

                <tr className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono text-xs text-[#859397]">TXN-882103</td>
                  <td className="p-4 font-bold text-[#e5e2e1]">Zeritu Kebede</td>
                  <td className="p-4 font-mono text-[#00daf6] font-bold">ETB 12,200.00</td>
                  <td className="p-4">
                    <span className="text-[10px] font-mono font-bold border border-[#3b494c]/30 px-2 py-0.5 rounded text-[#e5e2e1]">
                      TELEBIRR
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-[#00daf6] rounded-full"></div>
                      <span className="text-[10px] font-mono font-bold text-[#00daf6]">PROCESSED</span>
                    </div>
                  </td>
                </tr>

                <tr className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono text-xs text-[#859397]">TXN-882102</td>
                  <td className="p-4 font-bold text-[#e5e2e1]">Kuku Sebsibe</td>
                  <td className="p-4 font-mono text-[#00daf6] font-bold">ETB 5,600.00</td>
                  <td className="p-4">
                    <span className="text-[10px] font-mono font-bold border border-[#3b494c]/30 px-2 py-0.5 rounded text-[#e5e2e1]">
                      CHAPA
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-[#ffb4ab] rounded-full"></div>
                      <span className="text-[10px] font-mono font-bold text-[#ffb4ab]">FAILED</span>
                    </div>
                  </td>
                </tr>

                <tr className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono text-xs text-[#859397]">TXN-882101</td>
                  <td className="p-4 font-bold text-[#e5e2e1]">Gossaye Tesfaye</td>
                  <td className="p-4 font-mono text-[#00daf6] font-bold">ETB 15,000.00</td>
                  <td className="p-4">
                    <span className="text-[10px] font-mono font-bold border border-[#3b494c]/30 px-2 py-0.5 rounded text-[#e5e2e1]">
                      TELEBIRR
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-[#00daf6] rounded-full"></div>
                      <span className="text-[10px] font-mono font-bold text-[#00daf6]">PROCESSED</span>
                    </div>
                  </td>
                </tr>

                <tr className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono text-xs text-[#859397]">TXN-882100</td>
                  <td className="p-4 font-bold text-[#e5e2e1]">Sami Dan</td>
                  <td className="p-4 font-mono text-[#00daf6] font-bold">ETB 7,850.00</td>
                  <td className="p-4">
                    <span className="text-[10px] font-mono font-bold border border-[#3b494c]/30 px-2 py-0.5 rounded text-[#e5e2e1]">
                      CHAPA
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-[#00daf6] rounded-full"></div>
                      <span className="text-[10px] font-mono font-bold text-[#00daf6]">PROCESSED</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Financial Visualization */}
      <div className="glass-card rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 h-56 relative overflow-hidden flex flex-col justify-end">
        <div className="absolute inset-0 bg-gradient-to-t from-[#00daf6]/10 to-transparent pointer-events-none"></div>
        <div className="relative z-10 space-y-2">
          <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold tracking-widest">
            Revenue Velocity (30 Days)
          </p>
          <div className="flex items-end gap-2 h-32">
            <div className="flex-1 bg-[#00daf6]/20 h-[20%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[35%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[45%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[60%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[55%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[70%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6] h-[85%] rounded-t shadow-[0_0_10px_rgba(0,218,246,0.5)]"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[65%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[50%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[60%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[80%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
            <div className="flex-1 bg-[#00daf6]/20 h-[90%] rounded-t hover:bg-[#00daf6] transition-colors"></div>
          </div>
        </div>
      </div>
    </div>
  );
};
