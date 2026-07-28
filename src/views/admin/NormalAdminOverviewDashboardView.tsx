import React, { useState } from 'react';

interface NormalAdminOverviewDashboardViewProps {
  onBack?: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const NormalAdminOverviewDashboardView: React.FC<NormalAdminOverviewDashboardViewProps> = ({
  onBack,
  onNavigateTab,
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="space-y-10 animate-fadeIn text-[#e5e2e1] font-sans pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <header className="pb-4 border-b border-[#2a2a2a]">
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
        <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1] mb-2">
          Dashboard Overview
        </h1>
        <p className="text-[#bac9cd] text-sm max-w-2xl">
          Welcome back to the Zema command center. Here is a summary of pending tasks and platform activity from the last 24 hours.
        </p>
      </header>

      {/* Stats Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Pending Artist Applications */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
              <span className="material-symbols-outlined text-3xl">person_add</span>
            </div>
            <span className="font-mono text-[10px] text-[#00daf6] font-bold px-2.5 py-1 bg-[#00daf6]/5 rounded border border-[#00daf6]/20">
              PRIORITY
            </span>
          </div>
          <h3 className="text-[#bac9cd] font-mono text-xs uppercase tracking-wider font-bold mb-1">
            Artist Applications
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-[#00daf6]">42</span>
            <span className="text-[#bac9cd] text-sm font-medium">Pending Review</span>
          </div>
          <div className="mt-4 flex items-center text-xs text-[#bac9cd]">
            <span className="material-symbols-outlined text-[#FFD700] mr-1 text-base">trending_up</span>
            <span className="text-[#FFD700] font-bold">12%</span>
            <span className="ml-1">increase since yesterday</span>
          </div>
        </div>

        {/* Pending Lyrics */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
              <span className="material-symbols-outlined text-3xl">subtitles</span>
            </div>
            <span className="font-mono text-[10px] text-[#bac9cd] font-bold px-2.5 py-1 bg-[#353534]/50 rounded border border-[#3b494c]/30">
              QUEUED
            </span>
          </div>
          <h3 className="text-[#bac9cd] font-mono text-xs uppercase tracking-wider font-bold mb-1">
            Pending Lyrics
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-[#00daf6]">128</span>
            <span className="text-[#bac9cd] text-sm font-medium">Submissions</span>
          </div>
          <div className="mt-4 flex items-center text-xs text-[#bac9cd]">
            <span className="material-symbols-outlined text-[#ffb4ab] mr-1 text-base">info</span>
            <span className="text-[#ffb4ab] font-bold">8</span>
            <span className="ml-1">expiring in 2 hours</span>
          </div>
        </div>

        {/* Flagged Content */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
              <span className="material-symbols-outlined text-3xl">report</span>
            </div>
            <span className="font-mono text-[10px] text-[#ffb4ab] font-bold px-2.5 py-1 bg-[#93000a]/20 rounded border border-[#ffb4ab]/20">
              URGENT
            </span>
          </div>
          <h3 className="text-[#bac9cd] font-mono text-xs uppercase tracking-wider font-bold mb-1">
            Flagged Content
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-[#00daf6]">14</span>
            <span className="text-[#bac9cd] text-sm font-medium">User Reports</span>
          </div>
          <div className="mt-4 flex items-center text-xs text-[#bac9cd]">
            <span className="material-symbols-outlined text-[#bac9cd] mr-1 text-base">history</span>
            <span>Last report 15m ago</span>
          </div>
        </div>

        {/* New Signups Today */}
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
              <span className="material-symbols-outlined text-3xl">group_add</span>
            </div>
            <span className="font-mono text-[10px] text-[#00daf6] font-bold px-2.5 py-1 bg-[#00daf6]/5 rounded border border-[#00daf6]/20">
              DAILY
            </span>
          </div>
          <h3 className="text-[#bac9cd] font-mono text-xs uppercase tracking-wider font-bold mb-1">
            New Signups
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-[#00daf6]">892</span>
            <span className="text-[#bac9cd] text-sm font-medium">Today</span>
          </div>
          <div className="mt-4 flex items-center text-xs text-[#bac9cd]">
            <span className="material-symbols-outlined text-[#00daf6] mr-1 text-base">auto_graph</span>
            <span className="text-[#00daf6] font-bold">+24%</span>
            <span className="ml-1">vs yesterday average</span>
          </div>
        </div>
      </div>

      {/* Activity Feed & Moderation Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity Feed */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-[#e5e2e1] flex items-center gap-2">
              <span className="material-symbols-outlined text-[#FFD700]">history</span>
              <span>Recent Activity</span>
            </h3>
            <button
              type="button"
              onClick={() => showToast('Opening complete platform audit activity log...')}
              className="text-[#00daf6] font-mono text-xs font-bold hover:underline uppercase tracking-widest cursor-pointer"
            >
              View Full Log
            </button>
          </div>

          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden divide-y divide-[#3b494c]/20">
            {/* Event 1 */}
            <div className="p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
              <img
                className="w-12 h-12 rounded-xl object-cover border border-[#3b494c]/30 shrink-0"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuARhsymlQHJkFnZrQGRnAIyw33eLljqUV6xuO6xAPROh98qOFo41NuAhF1Ia4xA1YlzlB5hFWD1ZFVOpfow7fRrD2GZXnizOfUU4my1suvwdDWl10FMrmjsYeQzT1WSHHZQJDi3rIEGXQKeRUcjo2fJ5o77ysj5ukBLzU7skDgREifafAr9rUQ3YM_vW36SeWVtcmMb4_rhLA39JzoVF58azxa5Yv6rqDA-RKR7Nqruydfws6X7bq0UBP-oFP3ezdUGKi-kipYry_w"
                alt="Rophnan Avatar"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-1 gap-1">
                  <p className="text-[#e5e2e1] text-sm">
                    <span className="font-bold text-[#00daf6]">Artist Rophnan</span> applied for artist verification.
                  </p>
                  <span className="text-xs text-[#bac9cd] font-mono shrink-0">2 HOURS AGO</span>
                </div>
                <p className="text-xs text-[#bac9cd] mb-3">
                  Submission includes 3 original tracks and valid identification docs.
                </p>
                <div className="flex gap-2 font-mono text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      showToast('Opening Artist Applications verification drawer...');
                      if (onNavigateTab) onNavigateTab('artists');
                    }}
                    className="px-4 py-1.5 bg-[#00daf6] text-[#00363e] rounded-full hover:scale-105 transition-transform cursor-pointer"
                  >
                    Review Now
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast('Dismissed activity notification')}
                    className="px-4 py-1.5 bg-[#353534] text-[#e5e2e1] rounded-full border border-[#3b494c]/30 hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>

            {/* Event 2 */}
            <div className="p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-[#93000a]/20 flex items-center justify-center shrink-0 border border-[#ffb4ab]/30 text-[#ffb4ab]">
                <span className="material-symbols-outlined text-2xl">warning</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-1 gap-1">
                  <p className="text-[#e5e2e1] text-sm">
                    <span className="font-bold text-[#ffb4ab]">System Alert:</span> High flag volume on track "Tizita Mashup".
                  </p>
                  <span className="text-xs text-[#bac9cd] font-mono shrink-0">4 HOURS AGO</span>
                </div>
                <p className="text-xs text-[#bac9cd] mb-3">
                  12 copyright claims detected from International Music Group.
                </p>
                <div className="flex gap-2 font-mono text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      showToast('Opening Content Moderation investigation tab...');
                      if (onNavigateTab) onNavigateTab('content');
                    }}
                    className="px-4 py-1.5 bg-[#93000a] text-[#ffb4ab] rounded-full hover:scale-105 transition-transform cursor-pointer"
                  >
                    Investigate
                  </button>
                </div>
              </div>
            </div>

            {/* Event 3 */}
            <div className="p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
              <img
                className="w-12 h-12 rounded-xl object-cover border border-[#3b494c]/30 shrink-0"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBiYrC1Tf7UqWBE1DY9Q7ArYtiYlhxF_0hHeBbSZouRUeQVTQ5yjUlMnjKC60qMmSbpnGi7D1qg_nd40WpVIE8kdGf1warzA9_yg0fDzDg5H6Yf5cBl1iOT8vDvA0K4zCcWkeht0cyw_aR2vDH5FEENOyeZFlnmnEao6YCDK-FHw5fpqkvGYFEXyL9-YUVhj97kMi63LWyAN3zbNjGaXDmG-lASNZXVPLlPOPguMhvAuEmUFOiBBlEcPsIKaZg70z8-bUWuLF4QkxU"
                alt="Hanna Avatar"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-1 gap-1">
                  <p className="text-[#e5e2e1] text-sm">
                    <span className="font-bold text-[#00daf6]">Moderator Hanna</span> approved lyric edits for "Abyssinia Dream".
                  </p>
                  <span className="text-xs text-[#bac9cd] font-mono shrink-0">6 HOURS AGO</span>
                </div>
                <p className="text-xs text-[#bac9cd]">Amharic transliteration checked and verified.</p>
              </div>
            </div>

            {/* Event 4 */}
            <div className="p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-[#FFD700]/10 flex items-center justify-center shrink-0 border border-[#FFD700]/30 text-[#FFD700]">
                <span className="material-symbols-outlined text-2xl">workspace_premium</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-1 gap-1">
                  <p className="text-[#e5e2e1] text-sm">
                    New Milestone: Platform reached <span className="font-bold text-[#FFD700]">50,000 Verified Artists</span>.
                  </p>
                  <span className="text-xs text-[#bac9cd] font-mono shrink-0">YESTERDAY</span>
                </div>
                <p className="text-xs text-[#bac9cd]">Community growth trending +18% above quarterly target.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Platform Health Sidebar */}
        <div className="space-y-8">
          <div>
            <h3 className="text-xl font-bold text-[#e5e2e1] mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00daf6]">analytics</span>
              <span>Content Stats</span>
            </h3>
            <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 p-6 space-y-6">
              <div>
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-[#bac9cd]">Lyric Accuracy</span>
                  <span className="text-[#00daf6] font-bold">94.2%</span>
                </div>
                <div className="w-full bg-[#2a2a2a] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#00daf6] h-full w-[94.2%] shadow-[0_0_8px_rgba(0,218,246,0.5)]"></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-[#bac9cd]">Artist Response Time</span>
                  <span className="text-[#FFD700] font-bold">1.2h</span>
                </div>
                <div className="w-full bg-[#2a2a2a] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#FFD700] h-full w-[85%] shadow-[0_0_8px_rgba(255,215,0,0.5)]"></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-[#bac9cd]">Copyright Cleanliness</span>
                  <span className="text-[#a2efff] font-bold">98.9%</span>
                </div>
                <div className="w-full bg-[#2a2a2a] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#a2efff] h-full w-[98.9%]"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions Card */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#FFD700]/20 p-6">
            <h4 className="font-mono text-xs font-bold text-[#FFD700] uppercase tracking-widest mb-4">
              Quick Insights
            </h4>
            <ul className="space-y-4 text-xs font-sans">
              <li className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#00daf6] text-xl shrink-0">cloud_download</span>
                <p className="text-[#bac9cd]">
                  Data Saver mode active for <span className="text-[#e5e2e1] font-bold">62%</span> of users.
                </p>
              </li>
              <li className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#00daf6] text-xl shrink-0">language</span>
                <p className="text-[#bac9cd]">
                  Top region: <span className="text-[#e5e2e1] font-bold">Addis Ababa</span>
                </p>
              </li>
              <li className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#00daf6] text-xl shrink-0">bolt</span>
                <p className="text-[#bac9cd]">
                  API Latency: <span className="text-[#00daf6] font-bold">42ms</span>
                </p>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => showToast('Generating daily platform audit report...')}
              className="w-full mt-6 py-2.5 bg-[#353534]/50 border border-[#3b494c]/30 text-[#e5e2e1] rounded-xl font-bold text-xs hover:bg-[#353534] transition-colors cursor-pointer font-mono"
            >
              Generate Daily Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
