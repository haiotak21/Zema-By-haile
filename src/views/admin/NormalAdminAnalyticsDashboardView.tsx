import React, { useState } from 'react';

interface NormalAdminAnalyticsDashboardViewProps {
  onBack?: () => void;
}

export const NormalAdminAnalyticsDashboardView: React.FC<NormalAdminAnalyticsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <main className="min-h-screen text-[#e5e2e1] font-sans pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      <div className="mx-auto py-6 space-y-10">
        {/* Header Section */}
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-4 hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Dashboard</span>
            </button>
          )}
          <h2 className="text-4xl md:text-5xl font-extrabold text-[#e5e2e1] mb-2 tracking-tight">
            Moderation Analytics
          </h2>
          <p className="text-[#bac9cd] text-base max-w-2xl">
            Performance overview of content moderation and system auditing. Tracking reviewer efficiency and platform integrity.
          </p>
        </div>

        {/* Bento Grid Stats */}
        <div className="grid grid-cols-12 gap-6">
          {/* Chart 1: Items Reviewed This Week (Bento Large) */}
          <div className="col-span-12 lg:col-span-8 glass-card p-8 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#859397]/10 relative overflow-hidden group hover:-translate-y-1 transition-transform">
            <div className="flex justify-between items-start mb-10">
              <div>
                <h3 className="text-2xl font-bold text-[#e5e2e1]">Weekly Throughput</h3>
                <p className="text-[#bac9cd] font-mono text-xs uppercase tracking-widest mt-1 font-bold">
                  Total Items Moderated
                </p>
              </div>
              <div className="px-3 py-1 border border-[#00daf6]/30 bg-[#00daf6]/10 rounded-full">
                <span className="font-mono text-xs text-[#00daf6] font-bold">+14% Productivity</span>
              </div>
            </div>
            <div className="flex items-end justify-between h-64 gap-3 relative">
              {/* Chart Grid Lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-10">
                <div className="border-t border-[#e5e2e1] w-full"></div>
                <div className="border-t border-[#e5e2e1] w-full"></div>
                <div className="border-t border-[#e5e2e1] w-full"></div>
              </div>

              {/* Bar Charts (Mocked Data) */}
              <div className="flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                <div className="w-full bg-[#353534]/30 rounded-t-lg relative flex flex-col justify-end overflow-hidden" style={{ height: '40%' }}>
                  <div className="bg-[#00daf6]/60 w-full h-full transition-all duration-700"></div>
                </div>
                <span className="font-mono text-xs text-[#bac9cd] font-bold">Mon</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                <div className="w-full bg-[#353534]/30 rounded-t-lg relative flex flex-col justify-end overflow-hidden" style={{ height: '65%' }}>
                  <div className="bg-[#00daf6]/80 w-full h-full transition-all duration-700"></div>
                </div>
                <span className="font-mono text-xs text-[#bac9cd] font-bold">Tue</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                <div className="w-full bg-[#353534]/30 rounded-t-lg relative flex flex-col justify-end overflow-hidden" style={{ height: '55%' }}>
                  <div className="bg-[#00daf6]/60 w-full h-full transition-all duration-700"></div>
                </div>
                <span className="font-mono text-xs text-[#bac9cd] font-bold">Wed</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                <div className="w-full bg-[#353534]/30 rounded-t-lg relative flex flex-col justify-end overflow-hidden" style={{ height: '85%' }}>
                  <div className="bg-[#00daf6] w-full h-full transition-all duration-700"></div>
                </div>
                <span className="font-mono text-xs text-[#bac9cd] font-bold">Thu</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                <div className="w-full bg-[#353534]/30 rounded-t-lg relative flex flex-col justify-end overflow-hidden" style={{ height: '70%' }}>
                  <div className="bg-[#00daf6]/80 w-full h-full transition-all duration-700"></div>
                </div>
                <span className="font-mono text-xs text-[#bac9cd] font-bold">Fri</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                <div className="w-full bg-[#353534]/30 rounded-t-lg relative flex flex-col justify-end overflow-hidden" style={{ height: '30%' }}>
                  <div className="bg-[#00daf6]/40 w-full h-full transition-all duration-700"></div>
                </div>
                <span className="font-mono text-xs text-[#bac9cd] font-bold">Sat</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-2 group/bar h-full justify-end">
                <div className="w-full bg-[#353534]/30 rounded-t-lg relative flex flex-col justify-end overflow-hidden" style={{ height: '25%' }}>
                  <div className="bg-[#00daf6]/40 w-full h-full transition-all duration-700"></div>
                </div>
                <span className="font-mono text-xs text-[#bac9cd] font-bold">Sun</span>
              </div>
            </div>
          </div>

          {/* Chart 2: Average Review Time (Bento Small) */}
          <div className="col-span-12 lg:col-span-4 glass-card p-8 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#859397]/10 flex flex-col hover:-translate-y-1 transition-transform">
            <h3 className="text-2xl font-bold text-[#e5e2e1] mb-1">Response Velocity</h3>
            <p className="text-[#bac9cd] font-mono text-xs uppercase tracking-widest mb-10 font-bold">
              Average time to review
            </p>
            <div className="flex-1 flex flex-col justify-center items-center text-center">
              <div className="relative w-40 h-40 flex items-center justify-center mb-6">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    className="text-[#353534]/30"
                    cx="80"
                    cy="80"
                    fill="transparent"
                    r="70"
                    stroke="currentColor"
                    strokeWidth="8"
                  ></circle>
                  <circle
                    className="text-[#FFD700]"
                    cx="80"
                    cy="80"
                    fill="transparent"
                    r="70"
                    stroke="currentColor"
                    strokeDasharray="440"
                    strokeDashoffset="110"
                    strokeWidth="8"
                  ></circle>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-extrabold text-[#FFD700]">4.2</span>
                  <span className="font-mono text-xs text-[#bac9cd] opacity-60 font-bold">MINUTES</span>
                </div>
              </div>
              <p className="text-[#e5e2e1] text-sm">
                Optimized efficiency: Reviews are <span className="text-[#FFD700] font-bold">12% faster</span> than last quarter targets.
              </p>
            </div>
          </div>

          {/* Chart 3: Approval vs Rejection (Large / Detailed) */}
          <div className="col-span-12 glass-card p-8 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#859397]/10 flex flex-col md:flex-row gap-8 hover:-translate-y-1 transition-transform">
            <div className="md:w-1/3 space-y-4">
              <h3 className="text-2xl font-bold text-[#e5e2e1] mb-1">Quality Control</h3>
              <p className="text-[#bac9cd] font-mono text-xs uppercase tracking-widest mb-6 font-bold">
                Approval vs Rejection Ratio
              </p>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-2 text-sm">
                    <span className="text-[#e5e2e1] font-medium">Approved Content</span>
                    <span className="font-mono text-xs text-[#00daf6] font-bold">88%</span>
                  </div>
                  <div className="w-full h-3 bg-[#353534]/30 rounded-full overflow-hidden">
                    <div className="h-full bg-[#00daf6] w-[88%] rounded-full shadow-[0_0_10px_rgba(0,218,246,0.5)]"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-2 text-sm">
                    <span className="text-[#e5e2e1] font-medium">Flagged / Rejected</span>
                    <span className="font-mono text-xs text-[#ffb4ab] font-bold">12%</span>
                  </div>
                  <div className="w-full h-3 bg-[#353534]/30 rounded-full overflow-hidden">
                    <div className="h-full bg-[#ffb4ab] w-[12%] rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-card bg-[#353534]/10 p-6 rounded-lg flex flex-col justify-center items-center border border-[#3b494c]/20">
                <span className="font-mono text-xs text-[#bac9cd] mb-2 font-bold uppercase">AUTO-PASS</span>
                <span className="text-2xl font-extrabold text-[#e5e2e1]">2,491</span>
              </div>
              <div className="glass-card bg-[#353534]/10 p-6 rounded-lg flex flex-col justify-center items-center border border-[#3b494c]/20">
                <span className="font-mono text-xs text-[#bac9cd] mb-2 font-bold uppercase">MANUAL PASS</span>
                <span className="text-2xl font-extrabold text-[#e5e2e1]">1,102</span>
              </div>
              <div className="glass-card bg-[#353534]/10 p-6 rounded-lg flex flex-col justify-center items-center border border-[#3b494c]/20">
                <span className="font-mono text-xs text-[#bac9cd] mb-2 font-bold uppercase">APPEALS</span>
                <span className="text-2xl font-extrabold text-[#e5e2e1]">144</span>
              </div>
              <div className="glass-card bg-[#353534]/10 p-6 rounded-lg flex flex-col justify-center items-center border border-[#3b494c]/20">
                <span className="font-mono text-xs text-[#bac9cd] mb-2 font-bold uppercase">ESCALATIONS</span>
                <span className="text-2xl font-extrabold text-[#ffb4ab]">12</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Meta */}
        <footer className="mt-12 flex justify-between items-center border-t border-[#3b494c]/30 pt-8 opacity-60">
          <p className="font-mono text-xs text-[#bac9cd] font-bold">DATA SYNCED: 2 MINUTES AGO</p>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => showToast('Downloading Analytics CSV...')}
              className="font-mono text-xs text-[#00daf6] uppercase tracking-widest hover:underline font-bold cursor-pointer"
            >
              Download CSV
            </button>
            <button
              type="button"
              onClick={() => showToast('Generating Full Analytics Report PDF...')}
              className="font-mono text-xs text-[#00daf6] uppercase tracking-widest hover:underline font-bold cursor-pointer"
            >
              Full Report
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
};
