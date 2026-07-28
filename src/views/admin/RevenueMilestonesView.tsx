import React, { useState } from 'react';

interface RevenueMilestonesViewProps {
  onBack?: () => void;
}

export const RevenueMilestonesView: React.FC<RevenueMilestonesViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

      {/* Ambient Background Lights */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#00daf6]/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#FFD700]/5 rounded-full blur-[120px]"></div>
      </div>

      <main className="max-w-[1440px] mx-auto space-y-8">
        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 pb-4 border-b border-[#2a2a2a]">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-2 hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Notifications</span>
            </button>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1] mb-1">
              Revenue Milestones
            </h1>
            <p className="text-[#bac9cd] text-sm max-w-xl">
              Performance analytics and financial clearance for the Q3 settlement period. High-value subscription tiers have exceeded the target thresholds.
            </p>
          </div>

          <div className="flex gap-4 w-full md:w-auto font-mono text-xs uppercase">
            <button
              type="button"
              onClick={() => showToast('Exporting Q3 Settlement Financial Report (PDF)...')}
              className="flex-1 md:flex-none px-6 h-12 bg-[#2a2a2a] border border-[#3b494c]/30 text-[#e5e2e1] rounded-full font-bold tracking-widest hover:bg-[#353534] transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Export Report</span>
            </button>
            <button
              type="button"
              onClick={() => showToast('Release Payout Batch of 7.4M ETB dispatches to TeleBirr...')}
              className="flex-1 md:flex-none px-6 h-12 bg-[#00daf6] text-[#00363e] font-bold tracking-widest rounded-full hover:scale-105 transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,218,246,0.3)] cursor-pointer active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                payments
              </span>
              <span>Release Payout</span>
            </button>
          </div>
        </header>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-12 gap-6">
          {/* Milestone Hero Card */}
          <section className="col-span-12 lg:col-span-8 glass-panel rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden flex flex-col justify-between min-h-[380px]">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-[#FFD700]/10 border border-[#FFD700]/20 text-[#FFD700] px-4 py-1 rounded-full font-mono text-xs uppercase font-bold mb-4">
                <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  workspace_premium
                </span>
                Target Achieved
              </div>
              <h2 className="text-2xl font-bold text-[#e5e2e1] mb-1">Quarterly Payout Threshold</h2>
              <p className="text-[#bac9cd] text-sm font-mono">ETB Settlement Ready</p>
            </div>

            <div className="relative z-10 flex flex-col md:flex-row items-end justify-between gap-6">
              <div>
                <div className="text-5xl md:text-6xl font-black leading-none text-[#00daf6] mb-2 tracking-tighter">
                  7.4M<span className="text-2xl font-medium text-[#bac9cd] ml-2">ETB</span>
                </div>
                <p className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest font-bold">
                  +24.5% vs Previous Quarter
                </p>
              </div>

              <div className="w-full md:w-64">
                <div className="flex justify-between font-mono text-xs uppercase mb-2 text-[#bac9cd]">
                  <span>Progress to Gold Tier</span>
                  <span className="text-[#FFD700] font-bold">92%</span>
                </div>
                <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-[#FFD700] shadow-[0_0_10px_rgba(255,215,0,0.5)]" style={{ width: '92%' }}></div>
                </div>
              </div>
            </div>
          </section>

          {/* Subscription Tier Mix */}
          <section className="col-span-12 md:col-span-6 lg:col-span-4 glass-panel rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
            <div>
              <h3 className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest mb-4 font-bold">
                Subscription Tier Mix
              </h3>
              <div className="space-y-4 font-sans text-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-[#00daf6]"></div>
                    <span>Premium Zema</span>
                  </div>
                  <span className="font-mono font-bold text-[#00daf6]">45%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-[#FFD700]"></div>
                    <span>Family Plan</span>
                  </div>
                  <span className="font-mono font-bold text-[#FFD700]">30%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-white/20"></div>
                    <span>Artist First</span>
                  </div>
                  <span className="font-mono font-bold text-[#bac9cd]">25%</span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div
                className="w-full h-28 bg-cover bg-center rounded-xl opacity-60 grayscale hover:grayscale-0 transition-all duration-700 border border-[#3b494c]/20"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD7rQVaoupGnS41HEKlcST-CYj6h-ywUCRjQr3LHwxIt-JXxjKqJAmEClTc6ztJn3wcg1R87wCwYeSYVZJAspRglfv4hSqMP0RBCwcaIUv_pXCTWP-OAJQX5RxOq1tQaVfY-RvwgQzv31x8AghkKtadcqGvtaV6Noefx5mufKbnc4s7JhH2oaxoNQo4V57IDttgeIXbvFQhZrWhni63-s7DJzfbPCNzk59DYTBzoTeWDLTnS_JtorbCA97p0Ce6iYYcDntssRhHc5A')",
                }}
              ></div>
            </div>
          </section>

          {/* Audit Readiness */}
          <section className="col-span-12 md:col-span-6 lg:col-span-4 glass-panel rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 rounded-xl bg-[#00daf6]/10 flex items-center justify-center text-[#00daf6]">
                <span className="material-symbols-outlined text-2xl">verified_user</span>
              </div>
              <span className="font-mono text-xs text-[#00daf6] font-bold uppercase tracking-widest">VERIFIED</span>
            </div>
            <h3 className="text-xl font-bold text-[#e5e2e1] mb-1">Audit Ready</h3>
            <p className="text-xs text-[#bac9cd] mb-6">
              All transactions since June 1st have been reconciled and digitally signed.
            </p>
            <div className="flex -space-x-3">
              <div className="w-8 h-8 rounded-full border-2 border-[#131313] overflow-hidden">
                <img
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBf6moI9x3q41U-nS9hlKKhCkuPxz0m_h1EJVLaNtoA1WTmin2uSkn0i_aGhM5kNUrTKE05uYJR3g7qVplL8qeno7CsVa7Z5T5fKnHw3OwNhuPyhPxIjNByVwqjR31cMX9YFW92Kl0LX13h1W2cpkAXfEtJCS7IKAJ_MCPuViTg32UUmN5sIgb_PPPeskscioemZbCUA-RH5jxABKokfl7R8cTdxr8i1gF1AgdmGjetTA04QdtonH5D-WoINX_85KDODpJfWbIR8AA"
                  alt="Audit Controller"
                />
              </div>
              <div className="w-8 h-8 rounded-full border-2 border-[#131313] overflow-hidden">
                <img
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAO69bcfijlnRHTS2_bX_V-FE1nrk3YsGUqz0W3MeyXqvfLsV7-GMiC1irQ8pKSuTJYdJC_TLwGMqHWSGE9jsedKUw8hcuWj1Zzgpx1vtXPEYXfDwTU8eCIONpqJPkbSpPrjqH-2jF45ZK6pmobP9f3P0JlEaO9L3_6hCPjDSrYuTi4Nwgi465IjskEbmLLawsowpclv3w9HJJFLvIcsbTiYkKorOlplwzk4lmt3WOXKqy4S6lnTueaO7NbkUjQpPfC5wU5TGKOTjc"
                  alt="Audit Controller"
                />
              </div>
              <div className="w-8 h-8 rounded-full border-2 border-[#131313] flex items-center justify-center bg-[#353534] text-[10px] font-bold text-[#e5e2e1] font-mono">
                +3
              </div>
            </div>
          </section>

          {/* Recent High-Value Payouts */}
          <section className="col-span-12 lg:col-span-8 glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden">
            <div className="p-4 border-b border-[#3b494c]/20 flex justify-between items-center bg-[#1c1b1b]/50">
              <h3 className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest font-bold">
                Recent High-Value Payouts
              </h3>
              <div className="flex gap-2 text-[#bac9cd]">
                <button type="button" className="p-1 hover:text-[#00daf6] transition-colors cursor-pointer">
                  <span className="material-symbols-outlined text-[20px]">filter_list</span>
                </button>
                <button type="button" className="p-1 hover:text-[#00daf6] transition-colors cursor-pointer">
                  <span className="material-symbols-outlined text-[20px]">more_vert</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-sans">
                <thead>
                  <tr className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest border-b border-[#3b494c]/20">
                    <th className="px-6 py-3 font-bold">Entity</th>
                    <th className="px-6 py-3 font-bold">Date</th>
                    <th className="px-6 py-3 font-bold">Amount</th>
                    <th className="px-6 py-3 font-bold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#FFD700]">
                        <span className="material-symbols-outlined text-[20px]">album</span>
                      </div>
                      <div>
                        <p className="font-bold text-[#e5e2e1]">Nahom Records</p>
                        <p className="text-xs text-[#bac9cd]">Label Payout</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs">Oct 12, 2026</td>
                    <td className="px-6 py-4 font-mono font-bold text-[#00daf6]">482,000 ETB</td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded bg-[#00daf6]/10 border border-[#00daf6]/20 text-[#00daf6]">
                        Pending Release
                      </span>
                    </td>
                  </tr>

                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#00daf6]">
                        <span className="material-symbols-outlined text-[20px]">mic</span>
                      </div>
                      <div>
                        <p className="font-bold text-[#e5e2e1]">Rophnan Official</p>
                        <p className="text-xs text-[#bac9cd]">Top Artist Bonus</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs">Oct 11, 2026</td>
                    <td className="px-6 py-4 font-mono font-bold text-[#FFD700]">215,000 ETB</td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded bg-[#FFD700]/10 border border-[#FFD700]/20 text-[#FFD700]">
                        In Review
                      </span>
                    </td>
                  </tr>

                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#bac9cd]">
                        <span className="material-symbols-outlined text-[20px]">corporate_fare</span>
                      </div>
                      <div>
                        <p className="font-bold text-[#e5e2e1]">Sodere Music</p>
                        <p className="text-xs text-[#bac9cd]">Distribution Share</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs">Oct 10, 2026</td>
                    <td className="px-6 py-4 font-mono font-bold text-[#00daf6]">1,020,000 ETB</td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded bg-[#00daf6]/10 border border-[#00daf6]/20 text-[#00daf6]">
                        Pending Release
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Connectivity Status */}
          <section className="col-span-12 md:col-span-12 lg:col-span-4 glass-panel rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
            <h3 className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest font-bold mb-4">
              Connectivity Status
            </h3>
            <div className="flex-1 flex flex-col justify-center items-center text-center">
              <div className="relative mb-4">
                <div className="w-20 h-20 rounded-full border-4 border-[#00daf6]/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-4xl text-[#00daf6] animate-pulse">cloud_done</span>
                </div>
              </div>
              <h4 className="text-lg font-bold text-[#e5e2e1] mb-1">Gateway Active</h4>
              <p className="text-xs text-[#bac9cd]">
                TeleBirr API integration is operational. Late-night settlement window is open.
              </p>
            </div>
            <div className="mt-6 flex gap-1">
              <div className="flex-1 h-1 rounded-full bg-[#00daf6]"></div>
              <div className="flex-1 h-1 rounded-full bg-[#00daf6]"></div>
              <div className="flex-1 h-1 rounded-full bg-[#00daf6]"></div>
              <div className="flex-1 h-1 rounded-full bg-white/10"></div>
            </div>
          </section>
        </div>

        {/* Footer Audit Note */}
        <footer className="pt-4 border-t border-[#3b494c]/20 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-mono text-[#bac9cd]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">info</span>
            <p>
              Last audit check performed by <span className="text-[#e5e2e1] font-bold">Admin-ID: 7712</span> at 04:30 AM EAT.
            </p>
          </div>
          <div className="flex gap-6 uppercase font-bold">
            <button type="button" onClick={() => showToast('Viewing Privacy Policy')} className="hover:text-[#00daf6] transition-colors cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={() => showToast('Viewing Financial Audit Logs')} className="hover:text-[#00daf6] transition-colors cursor-pointer">
              Audit Logs
            </button>
            <button type="button" onClick={() => showToast('Checking System Health')} className="hover:text-[#00daf6] transition-colors cursor-pointer">
              System Health
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
};
