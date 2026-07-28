import React, { useState } from 'react';

interface NormalAdminReportsDashboardViewProps {
  onBack?: () => void;
}

export const NormalAdminReportsDashboardView: React.FC<NormalAdminReportsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeReportId, setActiveReportId] = useState('1');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const queueItems = [
    {
      id: '1',
      title: 'Tizita (Modern Remix)',
      tag: 'Copyright Infringement',
      tagType: 'error',
      time: '2h ago',
      reporter: '@ethio_legal_music',
      flags: '+2 other flags',
    },
    {
      id: '2',
      title: 'Addis Ababa Nightlife',
      tag: 'Inappropriate Lyrics',
      tagType: 'gold',
      time: '5h ago',
      reporter: '@culture_guardian',
      flags: 'Primary investigation',
    },
    {
      id: '3',
      title: 'Artist: Teddy Afro Fan Page',
      tag: 'Spam / Bots',
      tagType: 'primary',
      time: '8h ago',
      reporter: '@moderator_bot_2',
      flags: 'Automated Detection',
    },
    {
      id: '4',
      title: 'Wollo Ambassel (Live)',
      tag: 'Low Quality',
      tagType: 'gold',
      time: 'Yesterday',
      reporter: '@audiophile_eth',
      flags: '',
    },
  ];

  return (
    <main className="min-h-screen text-[#e5e2e1] font-sans pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {onBack && (
        <div className="mb-4">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
          >
            <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
              arrow_back
            </span>
            <span>Back to Dashboard</span>
          </button>
        </div>
      )}

      {/* Moderation Queue Layout */}
      <div className="flex flex-col lg:flex-row gap-6 min-h-[750px]">
        {/* Left: Report List */}
        <section className="w-full lg:w-1/3 glass-card rounded-3xl border border-[#3b494c]/30 flex flex-col bg-[#0e0e0e]/80 overflow-hidden shrink-0">
          <div className="p-6 border-b border-[#3b494c]/30 flex justify-between items-center bg-[#1c1b1b]/50">
            <div>
              <h2 className="text-xl font-bold text-[#e5e2e1]">Moderation Queue</h2>
              <p className="font-mono text-[10px] text-[#bac9cd] mt-1 uppercase font-bold">12 PENDING REPORTS</p>
            </div>
            <button
              type="button"
              onClick={() => showToast('Filtering moderation queue...')}
              className="p-2 glass-panel rounded-lg hover:bg-[#353534] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">filter_list</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#3b494c]/20">
            {queueItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setActiveReportId(item.id)}
                className={`p-5 cursor-pointer transition-all ${activeReportId === item.id
                    ? 'border-l-4 border-[#00daf6] bg-[#00daf6]/5'
                    : 'hover:bg-[#353534]/30 border-l-4 border-transparent'
                  }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span
                    className={`px-2 py-0.5 font-mono text-[10px] font-bold rounded uppercase ${item.tagType === 'error'
                        ? 'bg-[#ffb4ab]/10 border border-[#ffb4ab]/30 text-[#ffb4ab]'
                        : item.tagType === 'gold'
                          ? 'bg-[#FFD700]/10 border border-[#FFD700]/30 text-[#FFD700]'
                          : 'bg-[#00daf6]/10 border border-[#00daf6]/30 text-[#00daf6]'
                      }`}
                  >
                    {item.tag}
                  </span>
                  <span className="font-mono text-[10px] text-[#bac9cd]">{item.time}</span>
                </div>
                <h3 className="font-bold text-sm text-[#e5e2e1] mb-1 truncate">{item.title}</h3>
                <p className="text-xs text-[#bac9cd] mb-3">
                  Reported by: <span className="text-[#00daf6] font-medium">{item.reporter}</span>
                </p>
                {item.flags && (
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      <div className="w-6 h-6 rounded-full border border-[#131313] bg-[#FFD700] flex items-center justify-center text-[10px] font-bold text-black">
                        C
                      </div>
                      <div className="w-6 h-6 rounded-full border border-[#131313] bg-[#00daf6] flex items-center justify-center text-[10px] font-bold text-black">
                        H
                      </div>
                    </div>
                    <span className="text-[11px] text-[#bac9cd]">{item.flags}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Right: Content & Detail View */}
        <section className="flex-1 glass-card rounded-3xl border border-[#3b494c]/30 flex flex-col bg-[#131313]/90 overflow-hidden">
          {/* Header with Quick Stats */}
          <div className="p-8 border-b border-[#3b494c]/30 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 bg-[#1c1b1b]/40">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2 h-2 rounded-full bg-[#ffb4ab] animate-pulse"></span>
                <span className="font-mono text-xs text-[#ffb4ab] uppercase tracking-widest font-bold">
                  Urgent Review Required
                </span>
              </div>
              <h2 className="text-3xl font-extrabold text-[#e5e2e1] leading-tight mb-1">
                Tizita (Modern Remix)
              </h2>
              <p className="text-xs text-[#bac9cd]">
                Uploaded by <span className="text-[#00daf6] underline cursor-pointer font-medium">@dj_ethio_vibes</span> • Album: Single • Released 2024
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => showToast('Playing audio content preview...')}
                className="px-4 py-2 border border-[#3b494c] rounded-full text-xs font-bold hover:bg-[#353534] transition-all flex items-center gap-2 text-[#e5e2e1] cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">visibility</span> Preview Content
              </button>
              <button
                type="button"
                onClick={() => showToast('Fetching complete reviewer audit history...')}
                className="px-4 py-2 bg-[#FFD700] text-black rounded-full text-xs font-bold hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                Review History
              </button>
            </div>
          </div>

          {/* Bento Detail Grid */}
          <div className="p-8 space-y-6 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Content Card */}
              <div className="xl:col-span-8 glass-card rounded-3xl p-6 relative overflow-hidden flex flex-col md:flex-row gap-6 bg-[#201f1f]/60 border border-[#3b494c]/20">
                <div className="w-44 h-44 rounded-2xl overflow-hidden shrink-0 group relative bg-[#1c1b1b]">
                  <img
                    className="w-full h-full object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuAMjvm7-jMjEA_xkuO9FjFclLgZGbe_AX8tSF_VuUNTTwhTcgmxi6dyq4lkqgWQ0kzA42apYDGXuhMHUK0p4bzbKfo5tjeToW2KnGq8q-dOTu_59y8LrL6hH-_OCnoiLo3Tn0tyxdBJrWSi1-eJNSrsOia3ORyX98R4aGlmJ2r4l4ANLrj93rCMVCBO8DSL2Kjyk_SgEn8HdaZjF_6geC8seaePjAXyKikKr6x2l-44rmcXNkNhCp4oqrwd8pLx-pf122ny8_8wUzI"
                    alt="Tizita Modern Remix Album Cover"
                  />
                  <div
                    onClick={() => showToast('Playing song snippet...')}
                    className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-5xl text-[#00daf6]">play_circle</span>
                  </div>
                </div>

                <div className="flex flex-col justify-center flex-1">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-3 py-1 bg-[#00daf6]/10 border border-[#00daf6]/30 text-[#00daf6] rounded-full font-mono text-[10px] font-bold">
                      WAV • 24-BIT
                    </span>
                    <span className="px-3 py-1 bg-white/10 border border-white/20 text-white rounded-full font-mono text-[10px] font-bold">
                      12.4M STREAMS
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-[#e5e2e1] mb-2">Alleged Violation Details</h4>
                  <p className="text-xs text-[#bac9cd] leading-relaxed mb-4">
                    The track matches 84% of the audio fingerprint of "Tizita" by Mulatu Astatke (1972). The reporter claims unauthorized sampling of the main saxophone lead without proper licensing or mechanical rights clearance.
                  </p>
                  <div className="flex gap-4">
                    <div className="bg-[#2a2a2a] rounded-xl p-3 flex-1">
                      <p className="text-[10px] text-[#bac9cd] uppercase font-mono mb-1 font-bold">Confidence Score</p>
                      <p className="text-xl font-bold text-[#00daf6]">92%</p>
                    </div>
                    <div className="bg-[#2a2a2a] rounded-xl p-3 flex-1">
                      <p className="text-[10px] text-[#bac9cd] uppercase font-mono mb-1 font-bold">Source Risk</p>
                      <p className="text-xl font-bold text-[#ffb4ab]">High</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reporter Profile */}
              <div className="xl:col-span-4 glass-card rounded-3xl p-6 flex flex-col items-center text-center bg-[#201f1f]/60 border border-[#3b494c]/20">
                <p className="font-mono text-[10px] text-[#bac9cd] uppercase mb-4 self-start font-bold">
                  Reporter Identity
                </p>
                <div className="w-16 h-16 rounded-full border-2 border-[#00daf6] p-1 mb-3">
                  <img
                    className="w-full h-full rounded-full object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBSHh_tebCfLx_jWPnTCxRr0ujzHZ48tjv_-FbV9Uw-mlc96hDJc4gksFxXIqAUgmAM-kQm28h1K1CFqLzqXQaKkG0zvoaq-1rlxK-pSqN7Av8HojJpqVQLHozo3PWzpZROoNf3O2BxV3LOxv4rrTOphRQ3rNsLDKhzaC1fAbNuFJIBqkEodwc0joLZWiCDMKOH0g45jYufDYYFzylb_J9NyTffFTz6zsjGPp_KFgD_gjShmfZsH3aJ4eIs03HcD2UySQKOZROgblc"
                    alt="Ethio Legal Music Logo"
                  />
                </div>
                <h4 className="font-bold text-base text-[#e5e2e1]">Ethio Legal Music</h4>
                <p className="text-xs text-[#bac9cd] mb-3">Verified Rights Holder Agency</p>
                <div className="w-full h-[1px] bg-[#3b494c]/30 mb-3"></div>
                <div className="space-y-2 w-full text-left font-mono text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-[#bac9cd]">Successful Reports</span>
                    <span className="font-bold text-[#e5e2e1]">142</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#bac9cd]">Account Trust</span>
                    <span className="font-bold text-emerald-400">9.8/10</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Opening Ethio Legal Music verification dossier...')}
                  className="mt-4 w-full py-2 bg-[#2a2a2a] rounded-xl text-xs font-bold hover:bg-[#353534] transition-colors cursor-pointer text-[#e5e2e1]"
                >
                  View Full Dossier
                </button>
              </div>
            </div>

            {/* Complaint Details */}
            <div className="glass-card rounded-3xl p-6 bg-[#201f1f]/60 border border-[#3b494c]/20">
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#ffb4ab]">flag</span>
                <h4 className="text-lg font-bold text-[#e5e2e1]">Detailed Complaint Statement</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <p className="text-xs text-[#bac9cd] italic leading-relaxed">
                    "This track contains a direct loop of the iconic saxophone line from the 0:12 mark of the original 'Tizita' composition. The uploader has not provided proof of licensing. We represent the estate of the original composer and demand immediate removal to prevent further royalty leakage."
                  </p>
                  <div className="bg-[#1c1b1b] rounded-xl p-4 flex items-center gap-4 border border-[#3b494c]/30">
                    <span className="material-symbols-outlined text-[#00daf6]">description</span>
                    <div>
                      <p className="text-xs font-bold text-[#e5e2e1]">copyright_certificate_TZ-99.pdf</p>
                      <p className="text-[10px] font-mono text-[#bac9cd]">Evidence Attachment • 2.4 MB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast('Downloading copyright_certificate_TZ-99.pdf...')}
                      className="ml-auto p-2 hover:text-[#00daf6] transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined">download</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <p className="font-mono text-[10px] text-[#bac9cd] uppercase mb-2 font-bold">
                      Previous Artist Offenses
                    </p>
                    <div className="flex gap-2">
                      <div className="h-2 w-full bg-[#ffb4ab] rounded-full"></div>
                      <div className="h-2 w-full bg-[#ffb4ab] rounded-full"></div>
                      <div className="h-2 w-full bg-[#2a2a2a] rounded-full"></div>
                      <div className="h-2 w-full bg-[#2a2a2a] rounded-full"></div>
                      <div className="h-2 w-full bg-[#2a2a2a] rounded-full"></div>
                    </div>
                    <p className="text-[10px] font-mono text-[#ffb4ab] mt-2 font-bold">
                      2 Warnings in the last 12 months
                    </p>
                  </div>
                  <div className="p-4 bg-[#93000a]/10 border border-[#ffb4ab]/20 rounded-xl">
                    <p className="text-xs text-[#ffb4ab] font-bold mb-1">Moderator Note</p>
                    <p className="text-[11px] text-[#bac9cd]">
                      Recommended Action: Takedown and Artist Warning. The similarity is undeniable and consistent with prior behavior.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="p-6 bg-[#1c1b1b] border-t border-[#3b494c]/30 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4 text-xs text-[#bac9cd] font-mono">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">schedule</span> Case opened 4h ago
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">person</span> Assigned to: You
              </span>
            </div>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => showToast('Report dismissed successfully.')}
                className="px-6 py-3 border border-[#3b494c] rounded-full text-xs font-bold hover:bg-[#353534] transition-all text-[#e5e2e1] cursor-pointer"
              >
                Dismiss Report
              </button>
              <button
                type="button"
                onClick={() => showToast('Official warning issued to user.')}
                className="px-6 py-3 border border-[#ffb4ab] text-[#ffb4ab] rounded-full text-xs font-bold hover:bg-[#ffb4ab] hover:text-black transition-all cursor-pointer"
              >
                Warn User
              </button>
              <button
                type="button"
                onClick={() => showToast('Content removed permanently from Zema platform.')}
                className="px-8 py-3 bg-[#93000a] text-white rounded-full text-xs font-black shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                Remove Content
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
